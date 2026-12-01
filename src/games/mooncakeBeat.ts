import { mooncakeLanes, places } from '../data/content'
import { burst, drawParticles, shake, spawnFloat, updateParticles, type Particle } from '../fx'
import { createNightScene, drawNightBackdrop, fitCanvas, type NightScene } from '../render/nightSky'
import type { GameExit } from './lanternRise'

type Note = {
  lane: number
  y: number
  hit: boolean
  missed: boolean
}

export function startMooncakeBeat(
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
        <h2>${places.mooncake.zh} · Mooncake Beat</h2>
        <p>Tap the matching filling as it crosses the golden line</p>
      </div>
      <div class="combo-banner" data-combo></div>
      <div class="bottom-controls">
        <div class="lane-row" data-lanes></div>
      </div>
      <div class="result-panel" data-result>
        <h2 data-result-title></h2>
        <p data-result-score></p>
        <p class="learn">${places.mooncake.learn}</p>
        <div class="result-actions">
          <button class="cta" type="button" data-retry>Play again</button>
          <button class="cta secondary" type="button" data-hub>Back to courtyard</button>
        </div>
      </div>
    </div>
  `

  const canvas = root.querySelector('canvas')!
  const floatLayer = root.querySelector('.float-layer') as HTMLElement
  const lanesEl = root.querySelector('[data-lanes]') as HTMLElement
  const scoreEl = root.querySelector('[data-score]') as HTMLElement
  const comboEl = root.querySelector('[data-combo]') as HTMLElement
  const resultEl = root.querySelector('[data-result]') as HTMLElement
  const resultTitle = root.querySelector('[data-result-title]') as HTMLElement
  const resultScore = root.querySelector('[data-result-score]') as HTMLElement

  lanesEl.innerHTML = mooncakeLanes
    .map(
      (lane) => `
      <button class="lane-btn" type="button" data-lane="${lane.id}">
        <span class="zh">${lane.zh}</span>
        <span class="en">${lane.en} · ${lane.key}</span>
      </button>
    `,
    )
    .join('')

  let w = 0
  let h = 0
  let scene: NightScene = createNightScene(1, 1)
  let particles: Particle[] = []
  let notes: Note[] = []
  let score = 0
  let combo = 0
  let lives = 5
  let ended = false
  let won = false
  let spawnTimer = 0
  let elapsed = 0
  let speed = 150
  let raf = 0
  let last = performance.now()
  const duration = 40

  function resize() {
    ;({ w, h } = fitCanvas(canvas))
    scene = createNightScene(w, h)
  }

  function hitLineY() {
    return h * 0.72
  }

  function laneX(lane: number) {
    const pad = w * 0.1
    const span = w - pad * 2
    return pad + (span * (lane + 0.5)) / 4
  }

  function resetRound() {
    ended = false
    won = false
    score = 0
    combo = 0
    lives = 5
    spawnTimer = 0.7
    elapsed = 0
    speed = 150
    notes = []
    particles = []
    resultEl.classList.remove('show')
    scoreEl.textContent = '0'
    comboEl.classList.remove('show')
  }

  function finish(success: boolean) {
    if (ended) return
    ended = true
    won = success
    resultTitle.textContent = success ? 'Perfect mooncake!' : 'Kitchen timeout'
    resultScore.textContent = `Score ${score} · combo peak celebrated`
    resultEl.classList.add('show')
  }

  function showCombo(text: string) {
    comboEl.textContent = text
    comboEl.classList.add('show')
    window.setTimeout(() => comboEl.classList.remove('show'), 420)
  }

  function flashLane(lane: number, good: boolean) {
    const btn = lanesEl.querySelector(`[data-lane="${lane}"]`) as HTMLElement | null
    if (!btn) return
    btn.classList.remove('flash-good', 'flash-bad')
    void btn.offsetWidth
    btn.classList.add(good ? 'flash-good' : 'flash-bad')
    window.setTimeout(() => btn.classList.remove('flash-good', 'flash-bad'), 180)
  }

  function hit(lane: number) {
    if (ended) return
    const line = hitLineY()
    let best: Note | null = null
    let bestDist = 64
    for (const note of notes) {
      if (note.lane !== lane || note.hit || note.missed) continue
      const d = Math.abs(note.y - line)
      if (d < bestDist) {
        bestDist = d
        best = note
      }
    }
    if (!best) {
      combo = 0
      flashLane(lane, false)
      shake(root)
      spawnFloat(floatLayer, 'Miss', laneX(lane), line - 20, '#ff6b7a')
      return
    }

    best.hit = true
    const perfect = bestDist < 22
    const points = perfect ? 140 : 90
    combo += 1
    score += points * Math.max(1, Math.floor(combo / 2) + 1)
    scoreEl.textContent = String(score)
    flashLane(lane, true)
    burst(particles, laneX(lane), line, mooncakeLanes[lane].color, 12, 180)
    spawnFloat(
      floatLayer,
      perfect ? 'PERFECT' : 'Good',
      laneX(lane),
      line - 24,
      perfect ? '#f0c14b' : '#7de0c2',
    )
    if (combo >= 2) showCombo(`x${combo} COMBO`)
  }

  function onKey(e: KeyboardEvent) {
    const map: Record<string, number> = { a: 0, s: 1, d: 2, f: 3 }
    const lane = map[e.key.toLowerCase()]
    if (lane === undefined) return
    e.preventDefault()
    hit(lane)
  }

  function loop(now: number) {
    const dt = Math.min(0.033, (now - last) / 1000)
    last = now
    scene.t += dt
    const ctx = canvas.getContext('2d')!

    if (!ended) {
      elapsed += dt
      speed = 150 + elapsed * 2.2
      spawnTimer -= dt
      if (spawnTimer <= 0) {
        notes.push({
          lane: Math.floor(Math.random() * 4),
          y: h * 0.12,
          hit: false,
          missed: false,
        })
        spawnTimer = Math.max(0.42, 0.95 - elapsed * 0.006)
      }

      const line = hitLineY()
      for (const note of notes) {
        if (note.hit || note.missed) continue
        note.y += speed * dt
        if (note.y > line + 58) {
          note.missed = true
          combo = 0
          lives -= 1
          shake(root)
          spawnFloat(floatLayer, 'Miss', laneX(note.lane), line, '#ff6b7a')
          if (lives <= 0) finish(false)
        }
      }
      notes = notes.filter((n) => !n.hit && !n.missed)

      if (elapsed >= duration) {
        score += lives * 200
        scoreEl.textContent = String(score)
        finish(true)
      }
    }

    updateParticles(particles, dt)
    drawNightBackdrop(ctx, w, h, scene, { showGround: false })

    // table
    const tableTop = h * 0.62
    const tableGrad = ctx.createLinearGradient(0, tableTop, 0, h)
    tableGrad.addColorStop(0, '#2a1c14')
    tableGrad.addColorStop(1, '#140e0a')
    ctx.fillStyle = tableGrad
    ctx.fillRect(0, tableTop, w, h - tableTop)

    // lanes
    for (let i = 0; i < 4; i++) {
      const x = laneX(i)
      ctx.strokeStyle = 'rgba(246,231,161,0.12)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(x, h * 0.14)
      ctx.lineTo(x, hitLineY() + 20)
      ctx.stroke()
    }

    // hit line
    ctx.strokeStyle = 'rgba(240,193,75,0.85)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(w * 0.08, hitLineY())
    ctx.lineTo(w * 0.92, hitLineY())
    ctx.stroke()

    // notes
    for (const note of notes) {
      if (note.hit) continue
      const x = laneX(note.lane)
      const color = mooncakeLanes[note.lane].color
      ctx.save()
      ctx.translate(x, note.y)
      ctx.fillStyle = color
      ctx.shadowColor = color
      ctx.shadowBlur = 12
      ctx.beginPath()
      ctx.roundRect(-18, -12, 36, 24, 8)
      ctx.fill()
      ctx.fillStyle = '#1a120c'
      ctx.font = '700 11px Outfit, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowBlur = 0
      ctx.fillText(mooncakeLanes[note.lane].zh, 0, 0)
      ctx.restore()
    }

    // lives + time
    ctx.fillStyle = '#f4efe4'
    ctx.font = '700 14px Outfit, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(`Lives ${'♥'.repeat(Math.max(0, lives))}${'♡'.repeat(Math.max(0, 5 - lives))}`, 16, 36)
    ctx.textAlign = 'right'
    ctx.fillText(`${Math.max(0, Math.ceil(duration - elapsed))}s`, w - 16, 36)

    drawParticles(ctx, particles)
    raf = requestAnimationFrame(loop)
  }

  resize()
  resetRound()
  raf = requestAnimationFrame(loop)

  lanesEl.querySelectorAll('[data-lane]').forEach((btn) => {
    btn.addEventListener('click', () => hit(Number((btn as HTMLElement).dataset.lane)))
  })
  window.addEventListener('keydown', onKey)
  window.addEventListener('resize', resize)

  const leave = () => onExit({ score, won })
  root.querySelector('[data-back]')!.addEventListener('click', leave)
  root.querySelector('[data-hub]')!.addEventListener('click', leave)
  root.querySelector('[data-retry]')!.addEventListener('click', resetRound)

  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('resize', resize)
  }
}
