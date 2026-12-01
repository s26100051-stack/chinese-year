export type GameId = 'lantern' | 'mooncake' | 'riddle'

export type GameRecord = {
  bestScore: number
  stars: number
  played: boolean
}

export type Progress = {
  games: Record<GameId, GameRecord>
  totalStars: number
}

const KEY = 'moon-festival-night-progress-v1'

const emptyGame = (): GameRecord => ({ bestScore: 0, stars: 0, played: false })

export function defaultProgress(): Progress {
  return {
    games: {
      lantern: emptyGame(),
      mooncake: emptyGame(),
      riddle: emptyGame(),
    },
    totalStars: 0,
  }
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaultProgress()
    const parsed = JSON.parse(raw) as Progress
    const base = defaultProgress()
    for (const id of Object.keys(base.games) as GameId[]) {
      if (parsed.games?.[id]) base.games[id] = { ...emptyGame(), ...parsed.games[id] }
    }
    base.totalStars = Object.values(base.games).reduce((sum, g) => sum + g.stars, 0)
    return base
  } catch {
    return defaultProgress()
  }
}

export function saveProgress(progress: Progress): void {
  progress.totalStars = Object.values(progress.games).reduce((sum, g) => sum + g.stars, 0)
  localStorage.setItem(KEY, JSON.stringify(progress))
}

export function starsFromScore(score: number, thresholds: [number, number, number]): number {
  if (score >= thresholds[2]) return 3
  if (score >= thresholds[1]) return 2
  if (score >= thresholds[0]) return 1
  return 0
}

export function recordResult(
  progress: Progress,
  id: GameId,
  score: number,
  thresholds: [number, number, number],
): { stars: number; isBest: boolean } {
  const stars = starsFromScore(score, thresholds)
  const game = progress.games[id]
  const isBest = score > game.bestScore
  game.played = true
  game.bestScore = Math.max(game.bestScore, score)
  game.stars = Math.max(game.stars, stars)
  saveProgress(progress)
  return { stars, isBest }
}
