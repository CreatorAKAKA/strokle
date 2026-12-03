export type Difficulty =
  'N5' | 'N4' | 'N3' | 'N2' | 'N1' | 'All'

export type GameRecord = {
  id: string
  difficulty: Difficulty
  target: string
  won: boolean
  guesses: number
  guessedKanji?: string[]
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
}

export function getGameAssists(game: GameRecord) {
  return game.hintsUsed
    + Number(game.autoFilterUsed ?? false)
    + Number(game.jlptFilterUsed ?? false)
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

  for (const game of history) {
    currentStreak = game.won ? currentStreak + 1 : 0
    bestStreak = Math.max(bestStreak, currentStreak)
  }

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
    distribution,
    assists,
    kdRatio,
    soloWins,
    uniqueKanjiUsed,
    uniqueKanjiEncountered,
    uniqueKanjiSolved,
  }
}