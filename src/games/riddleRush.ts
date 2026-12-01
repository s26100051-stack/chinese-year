import { places, riddles, type Riddle } from '../data/content'
import { shake, spawnFloat, starString } from '../fx'
import { createNightScene, drawNightBackdrop, fitCanvas, type NightScene } from '../render/nightSky'
import type { GameExit } from './lanternRise'

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function startRiddleRush(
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
        <h2>${places.riddle.zh} · Riddle Rush</h2>
        <p>Answer before the lantern timer burns out</p>
      </div>
      <div class="combo-banner" data-combo></div>
      <div class="riddle-card" data-card>
        <p class="prompt" data-prompt></p>
        <div class="choices" data-choices></div>
      </div>
      <div class="timer-bar"><span data-timer></span></div>
      <div class="result-panel" data-result>
        <h2 data-result-title></h2>
        <p data-result-score></p>
        <p class="learn">${places.riddle.learn}</p>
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
  const comboEl = root.querySelector('[data-combo]') as HTMLElement
  const promptEl = root.querySelector('[data-prompt]') as HTMLElement
  const choicesEl = root.querySelector('[data-choices]') as HTMLElement
  const timerEl = root.querySelector('[data-timer]') as HTMLElement
  const cardEl = root.querySelector('[data-card]') as HTMLElement
  const resultEl = root.querySelector('[data-result]') as HTMLElement
  const resultTitle = root.querySelector('[data-result-title]') as HTMLElement
  const resultScore = root.querySelector('[data-result-score]') as HTMLElement

  let w = 0
  let h = 0
  let scene: NightScene = createNightScene(1, 1)
  let queue: Riddle[] = []
  let current: Riddle | null = null
  let score = 0
  let combo = 0
  let round = 0
  const maxRounds = 8
  let timeLeft = 1
  let timeMax = 7
  let locked = false
  let ended = false
  let won = false
  let raf = 0
  let last = performance.now()

  function resize() {
    ;({ w, h } = fitCanvas(canvas))
    scene = createNightScene(w, h)
  }

  function showCombo(text: string) {
    comboEl.textContent = text
    comboEl.classList.add('show')
    window.setTimeout(() => comboEl.classList.remove('show'), 450)
  }

  function renderQuestion() {
    if (!current) return
    promptEl.textContent = current.prompt
    choicesEl.innerHTML = current.choices
      .map(
        (choice, i) =>
          `<button class="choice-btn" type="button" data-choice="${i}">${choice}</button>`,
      )
      .join('')
    choicesEl.querySelectorAll('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => answer(Number((btn as HTMLElement).dataset.choice)))
    })
    cardEl.style.opacity = '1'
    locked = false
    timeMax = Math.max(4.2, 7.2 - round * 0.25)
    timeLeft = timeMax
  }

  function nextQuestion() {
    if (round >= maxRounds) {
      finish(true)
      return
    }
    current = queue[round]
    round += 1
    renderQuestion()
  }

  function finish(success: boolean) {
    if (ended) return
    ended = true
    won = success
    cardEl.style.opacity = '0.35'
    resultTitle.textContent = success ? 'Lantern master!' : 'The lantern drifted off'
    resultScore.textContent = `Score ${score} · ${starString(Math.min(3, Math.floor(score / 600)))}`
    resultEl.classList.add('show')
  }

  function answer(choice: number) {
    if (!current || locked || ended) return
    locked = true
    const buttons = [...choicesEl.querySelectorAll('.choice-btn')] as HTMLButtonElement[]
    const correct = choice === current.answer
    buttons.forEach((btn, i) => {
      if (i === current!.answer) btn.classList.add('correct')
      if (i === choice && !correct) btn.classList.add('wrong')
    })

    const rect = cardEl.getBoundingClientRect()
    if (correct) {
      combo += 1
      const bonus = Math.floor(120 + timeLeft * 40) * Math.max(1, Math.min(combo, 5))
      score += bonus
      scoreEl.textContent = String(score)
      spawnFloat(floatLayer, current.tip, rect.left + rect.width / 2, rect.top, '#7de0c2')
      showCombo(combo > 1 ? `x${combo} STREAK` : 'Bright!')
      window.setTimeout(() => nextQuestion(), 650)
    } else {
      combo = 0
      shake(root)
      spawnFloat(floatLayer, 'Try the next lantern', rect.left + rect.width / 2, rect.top, '#ff6b7a')
      score = Math.max(0, score - 40)
      scoreEl.textContent = String(score)
      window.setTimeout(() => nextQuestion(), 850)
    }
  }

  function resetRound() {
    ended = false
    won = false
    score = 0
    combo = 0
    round = 0
    locked = false
    queue = shuffle(riddles).slice(0, maxRounds)
    resultEl.classList.remove('show')
    scoreEl.textContent = '0'
    comboEl.classList.remove('show')
    nextQuestion()
  }

  function loop(now: number) {
    const dt = Math.min(0.033, (now - last) / 1000)
    last = now
    scene.t += dt
    const ctx = canvas.getContext('2d')!

    if (!ended && current && !locked) {
      timeLeft -= dt
      const pct = Math.max(0, timeLeft / timeMax)
      timerEl.style.transform = `scaleX(${pct})`
      if (timeLeft <= 0) {
        locked = true
        combo = 0
        shake(root)
        spawnFloat(floatLayer, 'Too slow!', w / 2, h * 0.28, '#ff6b7a')
        window.setTimeout(() => nextQuestion(), 500)
      }
    } else if (ended) {
      timerEl.style.transform = 'scaleX(0)'
    }

    drawNightBackdrop(ctx, w, h, scene, { showGround: true })

    // floating festival lanterns drifting
    for (let i = 0; i < 5; i++) {
      const x = ((scene.t * (20 + i * 8) + i * 120) % (w + 80)) - 40
      const y = h * 0.2 + Math.sin(scene.t * 1.2 + i) * 18 + i * 18
      ctx.save()
      ctx.translate(x, y)
      ctx.globalAlpha = 0.55
      ctx.fillStyle = '#e07a3a'
      ctx.shadowColor = '#e07a3a'
      ctx.shadowBlur = 16
      ctx.beginPath()
      ctx.moveTo(-8, -6)
      ctx.quadraticCurveTo(-11, 6, -6, 12)
      ctx.lineTo(6, 12)
      ctx.quadraticCurveTo(11, 6, 8, -6)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }

    raf = requestAnimationFrame(loop)
  }

  resize()
  resetRound()
  raf = requestAnimationFrame(loop)
  window.addEventListener('resize', resize)

  const leave = () => onExit({ score, won })
  root.querySelector('[data-back]')!.addEventListener('click', leave)
  root.querySelector('[data-hub]')!.addEventListener('click', leave)
  root.querySelector('[data-retry]')!.addEventListener('click', resetRound)

  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', resize)
  }
}
