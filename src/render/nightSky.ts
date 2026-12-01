type Star = { x: number; y: number; r: number; tw: number; phase: number }

export type NightScene = {
  stars: Star[]
  lanterns: { x: number; y: number; s: number; bob: number; hue: number }[]
  t: number
}

export function createNightScene(w: number, h: number): NightScene {
  const stars: Star[] = []
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: Math.random() * w,
      y: Math.random() * h * 0.72,
      r: 0.6 + Math.random() * 1.8,
      tw: 0.6 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
    })
  }
  const lanterns = Array.from({ length: 7 }, (_, i) => ({
    x: (w * (i + 0.6)) / 8 + (Math.random() * 20 - 10),
    y: h * (0.55 + Math.random() * 0.25),
    s: 0.7 + Math.random() * 0.5,
    bob: Math.random() * Math.PI * 2,
    hue: 18 + Math.random() * 18,
  }))
  return { stars, lanterns, t: 0 }
}

export function resizeNightScene(scene: NightScene, w: number, h: number) {
  for (const s of scene.stars) {
    s.x = Math.random() * w
    s.y = Math.random() * h * 0.72
  }
  scene.lanterns.forEach((l, i) => {
    l.x = (w * (i + 0.6)) / 8
    l.y = h * (0.55 + Math.random() * 0.25)
  })
}

function drawLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  hue: number,
  glow: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  ctx.shadowColor = `hsla(${hue}, 90%, 55%, ${0.55 * glow})`
  ctx.shadowBlur = 18 * glow
  ctx.fillStyle = `hsl(${hue}, 78%, 52%)`
  ctx.beginPath()
  ctx.moveTo(-10, -8)
  ctx.quadraticCurveTo(-14, 8, -8, 16)
  ctx.lineTo(8, 16)
  ctx.quadraticCurveTo(14, 8, 10, -8)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = `hsl(${hue + 20}, 90%, 70%)`
  ctx.fillRect(-5, -12, 10, 5)
  ctx.strokeStyle = 'rgba(255,230,170,0.55)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, 16)
  ctx.lineTo(0, 26)
  ctx.stroke()
  ctx.restore()
}

export function drawNightBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: NightScene,
  opts?: { moonX?: number; moonY?: number; moonR?: number; showGround?: boolean },
) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#070b16')
  g.addColorStop(0.45, '#121c33')
  g.addColorStop(1, '#1a1420')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  for (const s of scene.stars) {
    const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(scene.t * s.tw + s.phase))
    ctx.globalAlpha = a
    ctx.fillStyle = '#fff6d8'
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  const mx = opts?.moonX ?? w * 0.78
  const my = opts?.moonY ?? h * 0.2
  const mr = opts?.moonR ?? Math.min(w, h) * 0.09
  const glow = ctx.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 2.4)
  glow.addColorStop(0, 'rgba(246,231,161,0.55)')
  glow.addColorStop(0.45, 'rgba(246,231,161,0.12)')
  glow.addColorStop(1, 'rgba(246,231,161,0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(mx, my, mr * 2.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#f6e7a1'
  ctx.beginPath()
  ctx.arc(mx, my, mr, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.18)'
  ctx.beginPath()
  ctx.arc(mx - mr * 0.25, my - mr * 0.2, mr * 0.35, 0, Math.PI * 2)
  ctx.fill()

  if (opts?.showGround !== false) {
    const ground = ctx.createLinearGradient(0, h * 0.68, 0, h)
    ground.addColorStop(0, 'rgba(18, 28, 40, 0)')
    ground.addColorStop(0.25, '#152033')
    ground.addColorStop(1, '#0d1524')
    ctx.fillStyle = ground
    ctx.fillRect(0, h * 0.68, w, h * 0.32)

    // courtyard silhouette
    ctx.fillStyle = '#0a101c'
    ctx.beginPath()
    ctx.moveTo(0, h * 0.78)
    ctx.lineTo(w * 0.18, h * 0.72)
    ctx.lineTo(w * 0.32, h * 0.76)
    ctx.lineTo(w * 0.5, h * 0.7)
    ctx.lineTo(w * 0.68, h * 0.75)
    ctx.lineTo(w * 0.86, h * 0.71)
    ctx.lineTo(w, h * 0.78)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.closePath()
    ctx.fill()

    for (const l of scene.lanterns) {
      const y = l.y + Math.sin(scene.t * 1.4 + l.bob) * 8
      drawLantern(ctx, l.x, y, l.s, l.hue, 1)
    }
  }
}

export function fitCanvas(canvas: HTMLCanvasElement): { w: number; h: number; dpr: number } {
  const rect = canvas.parentElement!.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.max(1, Math.floor(rect.width))
  const h = Math.max(1, Math.floor(rect.height))
  canvas.width = Math.floor(w * dpr)
  canvas.height = Math.floor(h * dpr)
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return { w, h, dpr }
}
