export function spawnFloat(layer: HTMLElement, text: string, x: number, y: number, color?: string) {
  const el = document.createElement('div')
  el.className = 'float-text'
  el.textContent = text
  el.style.left = `${x}px`
  el.style.top = `${y}px`
  if (color) el.style.color = color
  layer.appendChild(el)
  window.setTimeout(() => el.remove(), 900)
}

export function shake(el: HTMLElement) {
  el.classList.remove('shake')
  void el.offsetWidth
  el.classList.add('shake')
  window.setTimeout(() => el.classList.remove('shake'), 300)
}

export function starString(n: number): string {
  return '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n))
}

export type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  color: string
}

export function burst(
  particles: Particle[],
  x: number,
  y: number,
  color: string,
  count = 14,
  speed = 160,
) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2
    const s = speed * (0.35 + Math.random() * 0.8)
    particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0,
      max: 0.45 + Math.random() * 0.5,
      size: 2 + Math.random() * 3.5,
      color,
    })
  }
}

export function updateParticles(particles: Particle[], dt: number) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.life += dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy += 40 * dt
    if (p.life >= p.max) particles.splice(i, 1)
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
  for (const p of particles) {
    const t = 1 - p.life / p.max
    ctx.globalAlpha = Math.max(0, t)
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}
