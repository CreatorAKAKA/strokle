import type { Difficulty } from './strokleStats'
import type { MatchStatus } from './strokleMatcher'
import componentOverrides from './data/component-overrides.json'

export type SavedGame = {
  gameId: string
  target: string
  guesses: string[]
  componentMatchCounts?: Record<string, number>
  hasSutegoma: boolean
  guessColors: Record<string, Record<string, MatchStatus>>
  componentStatuses: Record<string, MatchStatus>
  revealedHints: number[]
  hintOrder?: number[]
  manualSelected?: string[]
  manualExcluded?: string[]
  filterQuery?: string
  strokeFilter?: number
  autoFilter?: boolean
  jlptFilter?: boolean
  autoFilterUsed?: boolean
  jlptFilterUsed?: boolean
}

const GAME_KEY = 'strokle-saved-games'
const DIFFICULTY_KEY = 'strokle-last-difficulty'

type SavedGames = Partial<Record<Difficulty, SavedGame>>

function getSavedGames(): SavedGames {
  try {
    const stored = localStorage.getItem(GAME_KEY)
    return stored ? JSON.parse(stored) : {}
  } catch {
    return {}
  }
}

export function getSavedGame(
  difficulty: Difficulty
): SavedGame | undefined {
  const game = getSavedGames()[difficulty]

  if (!game) return undefined

  const componentStatuses = {
    ...game.componentStatuses,
  }

  for (const character of Object.keys(
    componentOverrides.strokeVariants
  )) {
    delete componentStatuses[character]
  }

  return {
    ...game,
    componentStatuses,
  }
}

export function saveGame(
  difficulty: Difficulty,
  game: SavedGame
) {
  const games = getSavedGames()

  games[difficulty] = game

  localStorage.setItem(GAME_KEY, JSON.stringify(games))
}

export function getLastDifficulty(): Difficulty {
  const stored = localStorage.getItem(DIFFICULTY_KEY)

  const valid: Difficulty[] = [
    'N5', 'N4', 'N3', 'N2', 'N1', 'All'
  ]

  return valid.includes(stored as Difficulty)
    ? stored as Difficulty
    : 'N3'
}

export function saveLastDifficulty(difficulty: Difficulty) {
  localStorage.setItem(DIFFICULTY_KEY, difficulty)
}