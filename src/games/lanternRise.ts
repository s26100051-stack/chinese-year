import { burst, drawParticles, spawnFloat, updateParticles, type Particle } from '../fx'
import { createNightScene, drawNightBackdrop, fitCanvas, type NightScene } from '../render/nightSky'
import { places } from '../data/content'

export type GameExit = {
  score: number
  won: boolean
}

type Wind = { x: number; y: number; w: number; h: number; vx: number; dir: number }

export function startLanternRise(
  root: HTMLElement,
  onExit: (result: GameExit) => void,
): () => void {
  root.innerHTML = `
    <div class="canvas-wrap"><canvas></canvas></div>
    <div class="float-layer"></div>
    <div class="hud">
      <div class="top-bar">
        <button class="back-btn" type="button" data-back>← Courtyard</button>
        <div class="live-score"><span class="label">Score</span><span data-score>0</span></div>
      </div>
      <div class="game-help">
        <h2>${places.lantern.zh} · Lantern Rise</h2>
        <p>Hold to heat · release to coast · ride wind ribbons to the moon</p>
      </div>
      <div class="combo-banner" data-combo></div>
      <div class="bottom-controls">
        <div class="hold-hint" data-hint>Hold anywhere to heat the lantern</div>
      </div>
      <div class="result-panel" data-result>
        <h2 data-result-title></h2>
        <p data-result-score></p>
        <p class="learn">${places.lantern.learn}</p>
        <div class="result-actions">
          <button class="cta" type="button" data-retry>Play again</button>
          <button class="cta secondary" type="button" data-hub>Back to courtyard</button>
        </div>
      </div>
    </div>
  `

  const canvas = root.querySelector('canvas')!
  const floatLayer = root.querySelector('.float-layer') as HTMLElement
  const scoreEl = root.querySelector('[data-score]') as HTMLElement
  const hintEl = root.querySelector('[data-hint]') as HTMLElement
  const comboEl = root.querySelector('[data-combo]') as HTMLElement
  const resultEl = root.querySelector('[data-result]') as HTMLElement
  const resultTitle = root.querySelector('[data-result-title]') as HTMLElement
  const resultScore = root.querySelector('[data-result-score]') as HTMLElement

  let w = 0
  let h = 0
  let scene: NightScene = createNightScene(1, 1)
  let particles: Particle[] = []
  let winds: Wind[] = []
  let holding = false
  let heat = 0
  let score = 0
  let combo = 0
  let ended = false
  let won = false
  let started = false
  let raf = 0
  let last = performance.now()
  let windTick = 0

  const lantern = { x: 0, y: 0, vx: 0, vy: 0 }
  const moon = { x: 0, y: 0, r: 0 }

  function resize() {
    ;({ w, h } = fitCanvas(canvas))
    scene = createNightScene(w, h)
    moon.x = w * 0.78
    moon.y = h * 0.18
    moon.r = Math.min(w, h) * 0.09
    if (!started) {
      lantern.x = w * 0.28
      lantern.y = h * 0.72
      lantern.vx = 0
      lantern.vy = 0
    }
  }

  function resetRound() {
    ended = false
    won = false
    started = false
    holding = false
    heat = 0
    score = 0
    combo = 0
    windTick = 0
    particles = []
    resultEl.classList.remove('show')
    scoreEl.textContent = '0'
    hintEl.textContent = 'Hold anywhere to heat the lantern'
    comboEl.classList.remove('show')
    lantern.x = w * 0.28
    lantern.y = h * 0.72
    lantern.vx = 0
    lantern.vy = 0
    winds = Array.from({ length: 5 }, (_, i) => ({
      x: w * (0.15 + i * 0.14),
      y: h * (0.25 + (i % 3) * 0.12),
      w: 70 + (i % 2) * 30,
      h: 28,
      vx: 40 + i * 12,
      dir: i % 2 === 0 ? 1 : -1,
    }))
  }

  function finish(success: boolean) {
    if (ended) return
    ended = true
    won = success
    resultTitle.textContent = success ? 'You reached the moon!' : 'Lantern drifted away'
    resultScore.textContent = `Score ${score}${success ? ' · wish delivered' : ' · try another lift'}`
    resultEl.classList.add('show')
  }

  function showCombo(text: string) {
    comboEl.textContent = text
    comboEl.classList.add('show')
    window.setTimeout(() => comboEl.classList.remove('show'), 500)
  }

  function pointerDown(e: PointerEvent) {
    if (ended) return
    e.preventDefault()
    holding = true
    started = true
    hintEl.textContent = 'Heating… release to coast'
  }

  function pointerUp() {
    if (!holding || ended) return
    holding = false
    if (heat > 0.25) {
      lantern.vy -= 90 + heat * 220
      lantern.vx += (Math.random() - 0.5) * 40
      burst(particles, lantern.x, lantern.y + 10, '#ffb36a', 10, 120)
      spawnFloat(floatLayer, heat > 0.75 ? 'PERFECT LIFT' : 'Lift!', lantern.x, lantern.y - 20)
      if (heat > 0.75) {
        combo += 1
        score += 40 * combo
        showCombo(combo > 1 ? `x${combo} HEAT` : 'NICE HEAT')
      } else {
        combo = Math.max(0, combo - 1)
      }
      scoreEl.textContent = String(score)
    }
    heat = 0
    hintEl.textContent = 'Hold to heat · release to rise'
  }

  function loop(now: number) {
    const dt = Math.min(0.033, (now - last) / 1000)
    last = now
    scene.t += dt
    const ctx = canvas.getContext('2d')!

    if (!ended && started) {
      if (holding) {
        heat = Math.min(1, heat + dt * 0.85)
        lantern.vy -= heat * 140 * dt
        if (Math.random() < 0.4) {
          particles.push({
            x: lantern.x + (Math.random() - 0.5) * 10,
            y: lantern.y + 16,
            vx: (Math.random() - 0.5) * 20,
            vy: 30 + Math.random() * 40,
            life: 0,
            max: 0.4,
            size: 2,
            color: '#ffb36a',
          })
        }
      } else {
        heat = Math.max(0, heat - dt * 1.2)
        lantern.vy += 55 * dt
      }

      for (const wind of winds) {
        wind.x += wind.vx * wind.dir * dt
        if (wind.x < w * 0.08 || wind.x > w * 0.75) wind.dir *= -1
        const inWind =
          lantern.x > wind.x &&
          lantern.x < wind.x + wind.w &&
          lantern.y > wind.y &&
          lantern.y < wind.y + wind.h
        if (inWind) {
          lantern.vx += wind.dir * 90 * dt
          lantern.vy -= 70 * dt
          score += Math.floor(80 * dt)
          windTick += dt
          if (windTick > 0.35) {
            windTick = 0
            combo += 1
            showCombo(`WIND x${combo}`)
            spawnFloat(floatLayer, '+boost', lantern.x, lantern.y, '#7de0c2')
          }
        }
      }

      lantern.vx *= 0.99
      lantern.vy *= 0.995
      lantern.x += lantern.vx * dt
      lantern.y += lantern.vy * dt
      if (lantern.vy < -20) score += Math.floor((-lantern.vy) * 0.08)
      scoreEl.textContent = String(score)

      if (lantern.x < 16) {
        lantern.x = 16
        lantern.vx *= -0.4
      }
      if (lantern.x > w - 16) {
        lantern.x = w - 16
        lantern.vx *= -0.4
      }
      if (lantern.y > h - 20) {
        lantern.y = h - 20
        lantern.vy = Math.min(0, lantern.vy)
        finish(false)
      }
      if (lantern.y < 12) {
        lantern.y = 12
        lantern.vy *= 0.3
      }

      const dx = lantern.x - moon.x
      const dy = lantern.y - moon.y
      if (Math.hypot(dx, dy) < moon.r + 10) {
        score += 500 + combo * 50
        scoreEl.textContent = String(score)
        burst(particles, moon.x, moon.y, '#f6e7a1', 28, 220)
        finish(true)
      }
    }

    updateParticles(particles, dt)
    drawNightBackdrop(ctx, w, h, scene, {
      moonX: moon.x,
      moonY: moon.y,
      moonR: moon.r,
      showGround: true,
    })

    for (const wind of winds) {
      const grd = ctx.createLinearGradient(wind.x, wind.y, wind.x + wind.w, wind.y)
      grd.addColorStop(0, 'rgba(125,224,194,0)')
      grd.addColorStop(0.5, 'rgba(125,224,194,0.35)')
      grd.addColorStop(1, 'rgba(125,224,194,0)')
      ctx.fillStyle = grd
      ctx.beginPath()
      ctx.ellipse(wind.x + wind.w / 2, wind.y + wind.h / 2, wind.w / 2, wind.h / 2, 0, 0, Math.PI * 2)
      ctx.fill()
    }

    const glow = 0.45 + heat * 0.7
    ctx.save()
    ctx.translate(lantern.x, lantern.y)
    ctx.shadowColor = `rgba(255,160,70,${glow})`
    ctx.shadowBlur = 18 + heat * 22
    ctx.fillStyle = `rgb(${220 + heat * 35}, ${110 + heat * 40}, 50)`
    ctx.beginPath()
    ctx.moveTo(-14, -10)
    ctx.quadraticCurveTo(-18, 10, -10, 20)
    ctx.lineTo(10, 20)
    ctx.quadraticCurveTo(18, 10, 14, -10)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#ffe4a8'
    ctx.fillRect(-6, -16, 12, 7)
    ctx.strokeStyle = 'rgba(255,230,180,0.7)'
    ctx.beginPath()
    ctx.moveTo(0, 20)
    ctx.lineTo(0, 30)
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.15)'
    ctx.fillRect(-16, 36, 32, 5)
    ctx.fillStyle = '#f0c14b'
    ctx.fillRect(-16, 36, 32 * heat, 5)
    ctx.restore()

    drawParticles(ctx, particles)
    raf = requestAnimationFrame(loop)
  }

  const onResize = () => {
    const keep = started
    resize()
    if (!keep) resetRound()
  }

  resize()
  resetRound()
  raf = requestAnimationFrame(loop)

  canvas.addEventListener('pointerdown', pointerDown)
  window.addEventListener('pointerup', pointerUp)
  window.addEventListener('pointercancel', pointerUp)
  window.addEventListener('resize', onResize)

  const leave = () => onExit({ score, won })
  root.querySelector('[data-back]')!.addEventListener('click', leave)
  root.querySelector('[data-hub]')!.addEventListener('click', leave)
  root.querySelector('[data-retry]')!.addEventListener('click', resetRound)

  return () => {
    cancelAnimationFrame(raf)
    canvas.removeEventListener('pointerdown', pointerDown)
    window.removeEventListener('pointerup', pointerUp)
    window.removeEventListener('pointercancel', pointerUp)
    window.removeEventListener('resize', onResize)
  }
}
