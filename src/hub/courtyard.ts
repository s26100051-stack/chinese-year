import { places } from '../data/content'
import { starString } from '../fx'
import { createNightScene, drawNightBackdrop, fitCanvas, type NightScene } from '../render/nightSky'
import type { GameId, Progress } from '../state'

type Portal = {
  id: GameId
  x: number
  y: number
  w: number
  h: number
  hue: number
}

type Keys = Record<string, boolean>

export type CourtyardApi = {
  stop: () => void
  refresh: (progress: Progress) => void
  setEnabled: (on: boolean) => void
}

export function startCourtyard(
  root: HTMLElement,
  opts: {
    getProgress: () => Progress
    onEnterPortal: (id: GameId) => void
  },
): CourtyardApi {
  const canvas = root.querySelector<HTMLCanvasElement>('canvas[data-hub]')!
  const promptEl = root.querySelector<HTMLElement>('[data-portal-prompt]')!
  const hintEl = root.querySelector<HTMLElement>('[data-hub-hint]')!
  const creditEl = root.querySelector<HTMLElement>('[data-total-stars]')!

  let w = 0
  let h = 0
  let scene: NightScene = createNightScene(1, 1)
  let enabled = true
  let raf = 0
  let last = performance.now()
  let near: GameId | null = null
  let enterCooldown = 0.8
  let walkPhase = 0
  let facing = 1

  const keys: Keys = {}
  const touch = { x: 0, y: 0 }

  const player = {
    x: 0,
    y: 0,
    r: 16,
    speed: 210,
  }

  let portals: Portal[] = []
  let progress = opts.getProgress()

  function layout() {
    ;({ w, h } = fitCanvas(canvas))
    scene = createNightScene(w, h)
    const groundTop = h * 0.58
    const groundBot = h * 0.92
    const cy = (groundTop + groundBot) / 2 + 8
    portals = [
      { id: 'lantern', x: w * 0.18, y: cy, w: 88, h: 110, hue: 24 },
      { id: 'mooncake', x: w * 0.5, y: cy, w: 88, h: 110, hue: 42 },
      { id: 'riddle', x: w * 0.82, y: cy, w: 88, h: 110, hue: 160 },
    ]
    if (!player.x && !player.y) {
      player.x = w * 0.5
      player.y = Math.min(h * 0.82, groundBot - 20)
    } else {
      player.x = Math.max(28, Math.min(w - 28, player.x))
      player.y = Math.max(groundTop + 24, Math.min(groundBot - 12, player.y))
    }
  }

  function groundBounds() {
    return { top: h * 0.58, bot: h * 0.92, left: 24, right: w - 24 }
  }

  function refresh(next: Progress) {
    progress = next
    creditEl.textContent = `Credit ★ ${progress.totalStars}`
    const done = (Object.keys(places) as GameId[]).filter((id) => progress.games[id].stars > 0).length
    hintEl.textContent =
      done === 3
        ? 'All portals cleared. WASD to roam · E near a portal to replay for more credit.'
        : 'WASD move · walk into a glowing portal · win to earn Credit ★'
  }

  function overlapPortal(): Portal | null {
    for (const p of portals) {
      const dx = Math.abs(player.x - p.x)
      const dy = Math.abs(player.y - (p.y + 28))
      if (dx < p.w * 0.55 && dy < p.h * 0.48) return p
    }
    return null
  }

  function tryEnter() {
    if (!enabled || enterCooldown > 0) return
    const p = overlapPortal()
    if (!p) return
    enterCooldown = 1.2
    // nudge player out so return does not auto-reenter
    player.y = Math.min(groundBounds().bot - 12, p.y + p.h * 0.42)
    opts.onEnterPortal(p.id)
  }

  function drawCharacter(ctx: CanvasRenderingContext2D) {
    const bob = Math.sin(walkPhase * 2) * (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowLeft || keys.ArrowDown || keys.ArrowRight || touch.x || touch.y ? 2.5 : 0)
    ctx.save()
    ctx.translate(player.x, player.y + bob)
    ctx.scale(facing, 1)

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)'
    ctx.beginPath()
    ctx.ellipse(0, 10, 16, 6, 0, 0, Math.PI * 2)
    ctx.fill()

    // body robe
    ctx.fillStyle = '#c45c26'
    ctx.beginPath()
    ctx.moveTo(-12, -6)
    ctx.quadraticCurveTo(-14, 12, -8, 18)
    ctx.lineTo(8, 18)
    ctx.quadraticCurveTo(14, 12, 12, -6)
    ctx.closePath()
    ctx.fill()

    // sash
    ctx.fillStyle = '#f0c14b'
    ctx.fillRect(-11, 2, 22, 4)

    // head
    ctx.fillStyle = '#f3d2b3'
    ctx.beginPath()
    ctx.arc(0, -16, 11, 0, Math.PI * 2)
    ctx.fill()

    // hair
    ctx.fillStyle = '#1a1420'
    ctx.beginPath()
    ctx.arc(0, -20, 10, Math.PI, 0)
    ctx.fill()

    // lantern glow in hand
    ctx.fillStyle = '#e07a3a'
    ctx.shadowColor = '#e07a3a'
    ctx.shadowBlur = 12
    ctx.beginPath()
    ctx.roundRect(10, -4, 8, 10, 2)
    ctx.fill()
    ctx.shadowBlur = 0

    ctx.restore()
  }

  function drawPortal(ctx: CanvasRenderingContext2D, p: Portal, t: number) {
    const g = progress.games[p.id]
    const active = near === p.id
    const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 3 + p.x))
    ctx.save()
    ctx.translate(p.x, p.y)

    // base stone
    ctx.fillStyle = '#1a2233'
    ctx.fillRect(-p.w * 0.42, 28, p.w * 0.84, 14)

    // arch
    ctx.strokeStyle = active ? `hsla(${p.hue}, 90%, 65%, 0.95)` : `hsla(${p.hue}, 75%, 55%, 0.75)`
    ctx.lineWidth = 6
    ctx.shadowColor = `hsla(${p.hue}, 90%, 55%, ${0.35 + pulse * 0.45})`
    ctx.shadowBlur = active ? 28 : 16
    ctx.beginPath()
    ctx.moveTo(-p.w * 0.32, 28)
    ctx.lineTo(-p.w * 0.32, -p.h * 0.22)
    ctx.quadraticCurveTo(0, -p.h * 0.55, p.w * 0.32, -p.h * 0.22)
    ctx.lineTo(p.w * 0.32, 28)
    ctx.stroke()

    // portal swirl
    const grd = ctx.createRadialGradient(0, -10, 4, 0, -10, 36)
    grd.addColorStop(0, `hsla(${p.hue}, 90%, 70%, ${0.35 + pulse * 0.35})`)
    grd.addColorStop(1, `hsla(${p.hue}, 80%, 40%, 0)`)
    ctx.fillStyle = grd
    ctx.beginPath()
    ctx.ellipse(0, -8, 28, 36, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.shadowBlur = 0
    ctx.fillStyle = '#f6e7a1'
    ctx.font = '700 15px Fraunces, serif'
    ctx.textAlign = 'center'
    ctx.fillText(places[p.id].zh, 0, -p.h * 0.58)
    ctx.font = '600 11px Outfit, sans-serif'
    ctx.fillStyle = 'rgba(244,239,228,0.85)'
    ctx.fillText(places[p.id].en, 0, -p.h * 0.58 + 16)

    const label = g.played ? `${starString(g.stars)}  best ${g.bestScore}` : 'Enter for Credit ★'
    ctx.fillStyle = g.stars > 0 ? '#3ecf9a' : '#f0c14b'
    ctx.font = '700 12px Outfit, sans-serif'
    ctx.fillText(label, 0, 52)

    ctx.restore()
  }

  function loop(now: number) {
    const dt = Math.min(0.033, (now - last) / 1000)
    last = now
    scene.t += dt
    if (enterCooldown > 0) enterCooldown -= dt

    const ctx = canvas.getContext('2d')!
    const bounds = groundBounds()

    if (enabled) {
      let mx = 0
      let my = 0
      if (keys.KeyA || keys.ArrowLeft) mx -= 1
      if (keys.KeyD || keys.ArrowRight) mx += 1
      if (keys.KeyW || keys.ArrowUp) my -= 1
      if (keys.KeyS || keys.ArrowDown) my += 1
      mx += touch.x
      my += touch.y
      const mag = Math.hypot(mx, my)
      if (mag > 0) {
        mx /= mag
        my /= mag
        player.x += mx * player.speed * dt
        player.y += my * player.speed * dt
        walkPhase += dt * 10
        if (mx !== 0) facing = mx > 0 ? 1 : -1
      }
      player.x = Math.max(bounds.left, Math.min(bounds.right, player.x))
      player.y = Math.max(bounds.top + 20, Math.min(bounds.bot - 8, player.y))
    }

    const portal = overlapPortal()
    near = portal?.id ?? null
    if (portal && enabled) {
      promptEl.classList.add('show')
      promptEl.innerHTML = `<strong>${places[portal.id].zh} · ${places[portal.id].en}</strong><br/>Press <kbd>E</kbd> or <kbd>Enter</kbd> to play · win for Credit ★`
    } else {
      promptEl.classList.remove('show')
    }

    drawNightBackdrop(ctx, w, h, scene, { showGround: true })

    // stone path
    ctx.fillStyle = 'rgba(70, 78, 96, 0.35)'
    ctx.beginPath()
    ctx.moveTo(w * 0.12, h * 0.78)
    ctx.quadraticCurveTo(w * 0.5, h * 0.7, w * 0.88, h * 0.78)
    ctx.lineTo(w * 0.9, h * 0.86)
    ctx.quadraticCurveTo(w * 0.5, h * 0.8, w * 0.1, h * 0.86)
    ctx.closePath()
    ctx.fill()

    for (const p of portals) drawPortal(ctx, p, scene.t)
    drawCharacter(ctx)

    // WASD legend
    ctx.fillStyle = 'rgba(7,11,22,0.55)'
    ctx.fillRect(12, h - 54, 118, 40)
    ctx.strokeStyle = 'rgba(246,231,161,0.25)'
    ctx.strokeRect(12, h - 54, 118, 40)
    ctx.fillStyle = '#f4efe4'
    ctx.font = '700 12px Outfit, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('WASD move', 22, h - 38)
    ctx.fillStyle = '#c7bba8'
    ctx.fillText('E enter portal', 22, h - 22)

    raf = requestAnimationFrame(loop)
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!enabled) return
    keys[e.code] = true
    if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault()
      tryEnter()
    }
  }

  function onKeyUp(e: KeyboardEvent) {
    keys[e.code] = false
  }

  function syncTouchFromPads() {
    const pressed = new Set(
      [...root.querySelectorAll('[data-pad].held')].map((el) => (el as HTMLElement).dataset.pad!),
    )
    touch.x = pressed.has('left') ? -1 : pressed.has('right') ? 1 : 0
    touch.y = pressed.has('up') ? -1 : pressed.has('down') ? 1 : 0
  }

  function bindPad() {
    root.querySelectorAll('[data-pad]').forEach((btn) => {
      const down = (ev: Event) => {
        ev.preventDefault()
        const dir = (btn as HTMLElement).dataset.pad!
        if (dir === 'enter') {
          tryEnter()
          return
        }
        ;(btn as HTMLElement).classList.add('held')
        syncTouchFromPads()
      }
      const up = (ev: Event) => {
        ev.preventDefault()
        ;(btn as HTMLElement).classList.remove('held')
        syncTouchFromPads()
      }
      btn.addEventListener('pointerdown', down)
      btn.addEventListener('pointerup', up)
      btn.addEventListener('pointerleave', up)
      btn.addEventListener('pointercancel', up)
    })
  }

  function onResize() {
    layout()
  }

  layout()
  refresh(progress)
  bindPad()
  raf = requestAnimationFrame(loop)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('resize', onResize)

  return {
    stop() {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('resize', onResize)
    },
    refresh,
    setEnabled(on: boolean) {
      enabled = on
      if (!on) {
        for (const k of Object.keys(keys)) keys[k] = false
        touch.x = 0
        touch.y = 0
      } else {
        enterCooldown = 0.9
        progress = opts.getProgress()
        refresh(progress)
      }
    },
  }
}
