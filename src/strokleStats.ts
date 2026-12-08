import type { SavedGame } from './strokleSave'

export type BoardSnapshot = Pick<
  SavedGame,
  'guesses' | 'hasSutegoma' | 'guessColors'
>

export type Difficulty =
  'N5' | 'N4' | 'N3' | 'N2' | 'N1' | 'All'

export type GameRecord = {
  id: string
  difficulty: Difficulty
  target: string
  won: boolean
  guesses: number
  guessedKanji?: string[]
  componentMatchCounts?: Record<string, number>
  boardSnapshot?: BoardSnapshot
  hintsUsed: number
  autoFilterUsed?: boolean
  jlptFilterUsed?: boolean
  completedAt: number
}

const STORAGE_KEY = 'strokle-game-history'

export function getGameHistory(): GameRecord[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

export function recordGame(game: GameRecord) {
  const history = getGameHistory()

  if (history.some(item => item.id === game.id)) {
    return
  }

  history.push(game)

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(history)
  )

  window.dispatchEvent(
    new CustomEvent('strokle:game-completed')
  )
}

export function getGameAssists(
  game: Pick<GameRecord, 'hintsUsed' | 'autoFilterUsed' | 'jlptFilterUsed'>
) {
  return game.hintsUsed * 0.5
    + Number(game.autoFilterUsed ?? false)
    + Number(game.jlptFilterUsed ?? false) * 2
}

export const MAX_STREAK_SHIELDS = 3

function calculateShieldChange(game: GameRecord, before: number) {
  const blindSolve = game.won && getGameAssists(game) === 0

  let after = before

  if (blindSolve) {
    after = Math.min(MAX_STREAK_SHIELDS, before + 1)
  } else if (!game.won && before > 0) {
    after = before - 1
  }

  return {
    after,
    earned: after > before,
    consumed: after < before,
    full: blindSolve && before === MAX_STREAK_SHIELDS,
  }
}

export function getGameShieldResult(gameId: string) {
  const history = getGameHistory()
    .sort((a, b) => a.completedAt - b.completedAt)

  const game = history.find(item => item.id === gameId)

  if (!game) return null

  let shields = 0

  for (const item of history) {
    if (item.difficulty !== game.difficulty) continue

    const result = calculateShieldChange(item, shields)

    shields = result.after

    if (item.id === gameId) {
      return result
    }
  }

  return null
}

export function getStats(difficulty?: Difficulty) {
  const history = getGameHistory()
    .filter(game =>
      difficulty === undefined ||
      game.difficulty === difficulty
    )
    .sort((a, b) => a.completedAt - b.completedAt)

  const played = history.length
  const wins = history.filter(game => game.won)
  const losses = played - wins.length
  const assists = history.reduce(
    (sum, game) => sum + getGameAssists(game),
    0
  )

  const kdRatio = wins.length / Math.max(losses, 1)

  const soloWins = wins.filter(
    game => getGameAssists(game) === 0
  ).length

  const winRate = played
    ? wins.length / played * 100
    : 0

  const averageGuesses = wins.length
    ? wins.reduce((sum, game) => sum + game.guesses, 0)
      / wins.length
    : 0

  let currentStreak = 0
  let bestStreak = 0
  let protectedLosses = 0

  const shields: Record<Difficulty, number> = {
    N5: 0,
    N4: 0,
    N3: 0,
    N2: 0,
    N1: 0,
    All: 0,
  }

  for (const game of history) {
    const level = game.difficulty
    const result = calculateShieldChange(game, shields[level])

    shields[level] = result.after

    if (game.won) {
      currentStreak += 1
    } else if (result.consumed) {
      protectedLosses += 1
    } else {
      currentStreak = 0
    }

    bestStreak = Math.max(bestStreak, currentStreak)
  }

  const streakShields = difficulty === undefined
    ? Object.values(shields).reduce((sum, count) => sum + count, 0)
    : shields[difficulty]

  const distribution = Array.from(
    { length: 9 },
    (_, index) =>
      wins.filter(game => game.guesses === index + 1).length
  )

  const uniqueKanjiUsed = new Set(
    history.flatMap(game => game.guessedKanji ?? [])
  ).size

  const uniqueKanjiEncountered = new Set(
    history.map(game => game.target)
  ).size

  const uniqueKanjiSolved = new Set(
    wins.map(game => game.target)
  ).size

  return {
    played,
    wins: wins.length,
    losses,
    winRate,
    averageGuesses,
    currentStreak,
    bestStreak,
    streakShields,
    protectedLosses,
    distribution,
    assists,
    kdRatio,
    soloWins,
    uniqueKanjiUsed,
    uniqueKanjiEncountered,
    uniqueKanjiSolved,
  }
}