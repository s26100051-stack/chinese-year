import './style.css'
import { places, theme } from './data/content'
import { startLanternRise } from './games/lanternRise'
import { startMooncakeBeat } from './games/mooncakeBeat'
import { startRiddleRush } from './games/riddleRush'
import { startCourtyard, type CourtyardApi } from './hub/courtyard'
import { starString } from './fx'
import { createNightScene, drawNightBackdrop, fitCanvas } from './render/nightSky'
import {
  loadProgress,
  recordResult,
  saveProgress,
  type GameId,
  type Progress,
} from './state'

type Screen = 'title' | 'hub' | GameId

const app = document.querySelector<HTMLDivElement>('#app')!

app.innerHTML = `
  <section class="screen active" data-screen="title">
    <div class="canvas-wrap"><canvas data-bg="title"></canvas></div>
    <div class="title-panel">
      <div class="zh" style="font-family:var(--font-display);color:var(--moon);letter-spacing:0.08em;margin-bottom:4px">${theme.titleZh}</div>
      <h1>${theme.titleEn}</h1>
      <p class="subtitle">Walk a Mid-Autumn courtyard · learn by playing</p>
      <p class="blurb">${theme.tagline}</p>
      <div class="title-actions">
        <button class="cta" type="button" data-go-hub>Enter the courtyard</button>
      </div>
      <p class="blurb" style="margin:14px 0 0;font-size:0.82rem">Move with WASD, step into glowing portals, win mini-games for Credit ★</p>
    </div>
  </section>

  <section class="screen" data-screen="hub">
    <div class="canvas-wrap"><canvas data-hub></canvas></div>
    <div class="hud">
      <div class="top-bar">
        <div class="brand-chip">
          <span class="zh">${theme.titleZh}</span>
          <span class="en">2D courtyard · WASD to move · portals ahead</span>
        </div>
        <div class="score-chip"><span class="stars" data-total-stars>Credit ★ 0</span></div>
      </div>
      <div class="portal-prompt" data-portal-prompt></div>
      <div class="hub-hint" data-hub-hint>
        WASD move · walk to a portal · press E to enter · win for Credit ★
      </div>
      <div class="touch-pad" aria-label="On-screen controls">
        <button type="button" class="pad-btn" data-pad="up">W</button>
        <div class="pad-mid">
          <button type="button" class="pad-btn" data-pad="left">A</button>
          <button type="button" class="pad-btn enter" data-pad="enter">E</button>
          <button type="button" class="pad-btn" data-pad="right">D</button>
        </div>
        <button type="button" class="pad-btn" data-pad="down">S</button>
      </div>
    </div>
  </section>

  <section class="screen" data-screen="lantern"></section>
  <section class="screen" data-screen="mooncake"></section>
  <section class="screen" data-screen="riddle"></section>
`

let progress: Progress = loadProgress()
let current: Screen = 'title'
let cleanupGame: (() => void) | null = null
let courtyard: CourtyardApi | null = null
let bgRaf = 0

const titleCanvas = app.querySelector<HTMLCanvasElement>('canvas[data-bg="title"]')!
const titleScene = createNightScene(1, 1)

function ensureCourtyard() {
  if (courtyard) return
  const hub = app.querySelector<HTMLElement>('[data-screen="hub"]')!
  courtyard = startCourtyard(hub, {
    getProgress: () => progress,
    onEnterPortal: (id) => openGame(id),
  })
}

function setScreen(next: Screen) {
  if (cleanupGame) {
    cleanupGame()
    cleanupGame = null
  }
  current = next
  app.querySelectorAll('.screen').forEach((el) => {
    el.classList.toggle('active', (el as HTMLElement).dataset.screen === next)
  })

  if (next === 'hub') {
    ensureCourtyard()
    courtyard?.setEnabled(true)
    courtyard?.refresh(progress)
  } else {
    courtyard?.setEnabled(false)
  }
}

function openGame(id: GameId) {
  setScreen(id)
  const root = app.querySelector<HTMLElement>(`[data-screen="${id}"]`)!
  const starter =
    id === 'lantern' ? startLanternRise : id === 'mooncake' ? startMooncakeBeat : startRiddleRush

  cleanupGame = starter(root, (result) => {
    let stars = 0
    let isBest = false
    let creditLine = 'No credit this time — clear the challenge to earn ★'

    if (result.won) {
      ;({ stars, isBest } = recordResult(progress, id, result.score, places[id].thresholds))
      progress = loadProgress()
      creditLine =
        stars > 0
          ? `Credit +${stars} ★${isBest ? ' · new best' : ''}`
          : 'Cleared — push your score higher to earn Credit ★'
    } else if (result.score > 0) {
      const g = progress.games[id]
      g.played = true
      g.bestScore = Math.max(g.bestScore, result.score)
      saveProgress(progress)
      progress = loadProgress()
    }

    const tip = document.createElement('div')
    tip.className = 'tip-toast show'
    tip.innerHTML = `<strong>${places[id].zh}</strong><br/>${places[id].learn}<br/><span style="color:var(--gold)">${creditLine}</span><br/><span style="color:var(--ink-dim)">${starString(progress.games[id].stars)} total on this portal</span>`
    root.appendChild(tip)
    window.setTimeout(() => {
      tip.remove()
      setScreen('hub')
    }, 1700)
  })
}

function paintTitle(now: number) {
  titleScene.t = now / 1000
  if (current === 'title') {
    const { w, h } = fitCanvas(titleCanvas)
    const ctx = titleCanvas.getContext('2d')!
    drawNightBackdrop(ctx, w, h, titleScene, { showGround: true })
  }
  bgRaf = requestAnimationFrame(paintTitle)
}

function bootTitle() {
  const t = fitCanvas(titleCanvas)
  Object.assign(titleScene, createNightScene(t.w, t.h))
  cancelAnimationFrame(bgRaf)
  bgRaf = requestAnimationFrame(paintTitle)
}

app.querySelector('[data-go-hub]')!.addEventListener('click', () => setScreen('hub'))
window.addEventListener('resize', bootTitle)
bootTitle()
