import { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react'
import {
  recordGame,
  getGameAssists,
  getStats,
  getGameShieldResult,
  getGameHistory,
  MAX_STREAK_SHIELDS,
} from './strokleStats'
import './Strokle.css'
import validKanji from './data/valid-kanji.txt?raw'
import KanjiGlyph from './KanjiGlyph'
import StrokleBoard from './StrokleBoard'
import {
  matchVGKanji,
  countMatchedComponents,
} from './strokleMatcher'
import type { MatchStatus } from './strokleMatcher'
import joyoData from './data/joyo.json'
import eligibleHints from './data/hint-eligible.json'
import { loadTargetHints } from './strokleHintData'
import type { TargetHints } from './strokleHintData'
import {
  getSavedGame,
  saveGame,
  getLastDifficulty,
  saveLastDifficulty,
} from './strokleSave'
import { getKanjiTier } from './kanjiTiers'
import './kanjiTiers.css'

const StatsPanel = lazy(() => import('./StatsPanel'))
const RadicalBank = lazy(() => import('./RadicalBank'))

type Difficulty = 'N5' | 'N4' | 'N3' | 'N2' | 'N1' | 'All'

const difficulties: Difficulty[] = [
  'N5', 'N4', 'N3', 'N2', 'N1', 'All'
]
const validKanjiSet = new Set(validKanji)

const eligibleHintSet = new Set(eligibleHints)

function getAnswerPool(difficulty: Difficulty) {
  return Object.entries(joyoData)
    .filter(([kanji, data]) =>
      validKanjiSet.has(kanji) &&
      eligibleHintSet.has(kanji) &&
      (
        difficulty === 'All' ||
        data.jlpt_new === Number(difficulty.slice(1))
      )
    )
    .map(([kanji]) => kanji)
}

function shuffleHints() {
  const order = [0, 1, 2, 3]

  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }

  return order
}

type StrokleProps = {
  hotbar?: (string | null)[]
  xpByKanji?: Record<string, number>
}

function Strokle({
  hotbar = [],
  xpByKanji = {},
}: StrokleProps) {
  const [difficulty, setDifficulty] =
    useState<Difficulty>(getLastDifficulty)

  const [initialGame] = useState(
    () => getSavedGame(difficulty)
  )

  const [target, setTarget] = useState(() => {
    if (initialGame) return initialGame.target

    const pool = getAnswerPool(difficulty)

    return pool[Math.floor(Math.random() * pool.length)]
  })

  const [input, setInput] = useState('')
  const guessInputRef = useRef<HTMLInputElement>(null)

  const [guesses, setGuesses] = useState<string[]>(
    initialGame?.guesses ?? []
  )

  const [gameId, setGameId] = useState(
    () => initialGame?.gameId ?? crypto.randomUUID()
  )

  const [hasSutegoma, setHasSutegoma] = useState(
    initialGame?.hasSutegoma ?? false
  )

  const [guessColors, setGuessColors] = useState<
    Record<string, Record<string, MatchStatus>>
  >(initialGame?.guessColors ?? {})

  const [error, setError] = useState('')

  const [revealedHints, setRevealedHints] = useState<number[]>(
    initialGame?.revealedHints ?? []
  )

  const [hintOrder, setHintOrder] = useState<number[]>(
    () => initialGame?.hintOrder ?? shuffleHints()
  )

  const [manualSelected, setSelectedComponents] =
    useState<string[]>(initialGame?.manualSelected ?? [])

  const [manualExcluded, setExcludedComponents] =
    useState<string[]>(initialGame?.manualExcluded ?? [])

  const [filterQuery, setFilterQuery] =
    useState(initialGame?.filterQuery ?? '')

  const [strokeFilter, setStrokeFilter] =
    useState(initialGame?.strokeFilter ?? 0)

  const [autoFilter, setAutoFilter] = useState(
    initialGame?.autoFilter ?? false
  )

  const [jlptFilter, setJlptFilter] = useState(
    initialGame?.jlptFilter ?? false
  )

  const [autoFilterUsed, setAutoFilterUsed] = useState(
    initialGame?.autoFilterUsed ?? false
  )

  const [jlptFilterUsed, setJlptFilterUsed] = useState(
    initialGame?.jlptFilterUsed ?? false
  )

  const [componentMatchCounts, setComponentMatchCounts] =
    useState<Record<string, number>>(
      initialGame?.componentMatchCounts ?? {}
    )

  const maxHints = 4
  const [historyVersion, setHistoryVersion] = useState(0)

  useEffect(() => {
    const handleHistoryUpdate = () => {
      setHistoryVersion(version => version + 1)
    }

    window.addEventListener(
      'strokle:history-updated',
      handleHistoryUpdate
    )

    return () => {
      window.removeEventListener(
        'strokle:history-updated',
        handleHistoryUpdate
      )
    }
  }, [])

  const [showStats, setShowStats] = useState(false)
  const matchingRef = useRef(false)
  const [isMatching, setIsMatching] = useState(false)

  const won = guesses.includes(target)
  const lost = guesses.length >= 9 && !won
  const finished = won || lost
  const assists = getGameAssists({
    hintsUsed: revealedHints.length,
    autoFilterUsed,
    jlptFilterUsed,
  })

  const manualGuesses = [
    ...new Set(guesses.slice(hasSutegoma ? 1 : 0))
  ]

  const usageXP = manualGuesses.length * 3

  const historicalCounts = useMemo(
    () => finished
      ? getGameHistory().find(
          game => game.id === gameId
        )?.componentMatchCounts
      : undefined,
    [finished, gameId, historyVersion]
  )

  const rewardCounts = {
    ...componentMatchCounts,
    ...historicalCounts,
  }

  const componentXP = manualGuesses.reduce(
    (sum, kanji) =>
      sum + (rewardCounts[kanji] ?? 0),
    0
  )

  const solveXP = won ? 2 : 0
  const blindXP = won && assists === 0 ? 3 : 0
  const victoryXP = won ? 5 : 0

  const totalXP =
    usageXP + componentXP + solveXP + blindXP + victoryXP

  const { streakShields } = useMemo(
    () => getStats(difficulty),
    [difficulty, historyVersion]
  )

  const shieldResult = useMemo(
    () => finished ? getGameShieldResult(gameId) : null,
    [finished, gameId, historyVersion]
  )
  useEffect(() => {
    if (!finished) return

    recordGame({
      id: gameId,
      difficulty,
      target,
      won,
      guesses: guesses.length - (hasSutegoma ? 1 : 0),
      guessedKanji: guesses.slice(hasSutegoma ? 1 : 0),
      componentMatchCounts,
      boardSnapshot: {
        guesses: [...guesses],
        hasSutegoma,
        guessColors,
      },
      hintsUsed: revealedHints.length,
      autoFilterUsed,
      jlptFilterUsed,
      completedAt: Date.now(),
    })
    setHistoryVersion(version => version + 1)
  }, [
    finished,
    gameId,
    difficulty,
    target,
    won,
    guesses,
    hasSutegoma,
    guesses,
    hasSutegoma,
    guessColors,
    componentMatchCounts,
    revealedHints.length,
    autoFilterUsed,
    jlptFilterUsed,
  ])

  const [loadedHints, setLoadedHints] = useState<{
    target: string
    data: TargetHints | null
  } | null>(null)

  const [hintError, setHintError] = useState<string | null>(null)
  const [hintRetry, setHintRetry] = useState(0)

  useEffect(() => {
    let cancelled = false

    setHintError(null)

    loadTargetHints(target)
      .then(data => {
        if (!cancelled) {
          setLoadedHints({ target, data })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHintError(target)
        }
      })

    return () => {
      cancelled = true
    }
  }, [target, hintRetry])

  const hintsFailed = hintError === target
  const hintsLoading =
    loadedHints?.target !== target && !hintsFailed

  const targetHints =
    loadedHints?.target === target
      ? loadedHints.data
      : null

  const vocabularyHint = targetHints?.vocabulary ?? []

  const targetInfo = (
    joyoData as Record<string, {
      readings_on: string[]
      readings_kun: string[]
    }>
  )[target]

  const hintCount = Math.min(
    maxHints,
    vocabularyHint.length
  )

  const visibleHintOrder = hintOrder.filter(
    index => index < hintCount
  )

  const [componentStatuses, setComponentStatuses] =
    useState<Record<string, MatchStatus>>(
      initialGame?.componentStatuses ?? {}
    )

  useEffect(() => {
    if (hasSutegoma && guesses.length === 0) return

    saveGame(difficulty, {
      gameId,
      target,
      guesses,
      hasSutegoma,
      guessColors,
      componentMatchCounts,
      componentStatuses,
      revealedHints,
      hintOrder,
      manualSelected,
      manualExcluded,
      filterQuery,
      strokeFilter,
      autoFilter,
      jlptFilter,
      autoFilterUsed,
      jlptFilterUsed,
    })

    saveLastDifficulty(difficulty)
  }, [
    difficulty,
    gameId,
    target,
    guesses,
    hasSutegoma,
    guessColors,
    componentMatchCounts,
    componentStatuses,
    revealedHints,
    hintOrder,
    manualSelected,
    manualExcluded,
    filterQuery,
    strokeFilter,
    autoFilter,
    jlptFilter,
    autoFilterUsed,
    jlptFilterUsed,
  ])

  async function submitGuess(
    automaticGuess?: string,
    nextTarget?: string
  ) {

    if (matchingRef.current) return

    const automatic = automaticGuess !== undefined

    if (finished && !automatic) return

    const guess = automaticGuess ?? input.trim()
    const currentTarget = nextTarget ?? target

    if (!validKanjiSet.has(guess)) {
      setError('Kanji not in the current dictionary.')
      return
    }

    if (!automatic && guesses.includes(guess)) {
      setError('You already guessed this kanji.')
      return
    }

    matchingRef.current = true
    setIsMatching(true)

    try {
      const matches = await matchVGKanji(guess, currentTarget)
      console.table(matches)
      setComponentStatuses((previous) => {
        const updated = { ...previous }

        const priority: Record<string, number> = {
          correct: 3,
          misplaced: 2,
          absent: 1,
          nested: 0,
        }

        for (const match of matches) {
          const current = updated[match.character]

          if (
            (priority[match.status] ?? 0) >
            (priority[current] ?? 0)
          ) {
            updated[match.character] = match.status
          }
        }
        console.log('UPDATED STATUSES:', updated)
        return updated
      })

      const strokeColors: Record<string, MatchStatus> = {}

      for (const match of matches) {
        if (match.status === 'absent') continue

        for (const strokeId of match.strokeIds) {
          if (!strokeColors[strokeId]) {
            strokeColors[strokeId] = match.status
          }
        }
      }

      setGuessColors(previous => ({
        ...previous,
        [guess]: strokeColors,
      }))
      if (!automatic) {
        setComponentMatchCounts(previous => ({
          ...previous,
          [guess]: countMatchedComponents(matches),
        }))
      }
      setGuesses((previous) => [...previous, guess])
      setInput('')
      setError('')
    } catch (error) {
      console.error('Strokle matching failed:', error)
      setError('Could not check this guess. Please try again.')
      if (automatic) {
        setHasSutegoma(false)
      }
    } finally {
      matchingRef.current = false
      setIsMatching(false)
    }
  }

  function switchDifficulty(level: Difficulty) {
    if (level === difficulty || matchingRef.current) return

    const saved = getSavedGame(level)
    const pool = getAnswerPool(level)

    setDifficulty(level)

    setTarget(
      saved?.target ??
      pool[Math.floor(Math.random() * pool.length)]
    )

    setGameId(saved?.gameId ?? crypto.randomUUID())
    setGuesses(saved?.guesses ?? [])
    setHasSutegoma(saved?.hasSutegoma ?? false)
    setGuessColors(saved?.guessColors ?? {})
    setComponentMatchCounts(saved?.componentMatchCounts ?? {})
    setComponentStatuses(saved?.componentStatuses ?? {})
    setRevealedHints(saved?.revealedHints ?? [])
    setHintOrder(saved?.hintOrder ?? shuffleHints())
    setSelectedComponents(saved?.manualSelected ?? [])
    setExcludedComponents(saved?.manualExcluded ?? [])
    setFilterQuery(saved?.filterQuery ?? '')
    setStrokeFilter(saved?.strokeFilter ?? 0)
    setAutoFilter(saved?.autoFilter ?? false)
    setJlptFilter(saved?.jlptFilter ?? false)
    setAutoFilterUsed(saved?.autoFilterUsed ?? false)
    setJlptFilterUsed(saved?.jlptFilterUsed ?? false)

    setInput('')
    setError('')
  }

  async function newGame(
    nextDifficulty: Difficulty = difficulty,
    inheritGuess = false
  ) {
    if (matchingRef.current) return
    const previousAnswer = target
    const pool = getAnswerPool(nextDifficulty)

    const candidates = pool.filter(
      (kanji) => kanji !== previousAnswer
    )

    const nextTarget =
      candidates[Math.floor(Math.random() * candidates.length)]
      ?? pool[0]

    setDifficulty(nextDifficulty)
    setTarget(nextTarget)
    setGameId(crypto.randomUUID())
    setHasSutegoma(inheritGuess && previousAnswer !== nextTarget)
    setGuesses([])
    setGuessColors({})
    setComponentMatchCounts({})
    setComponentStatuses({})
    setInput('')
    setError('')
    setRevealedHints([])
    setHintOrder(shuffleHints())
    setSelectedComponents([])
    setExcludedComponents([])
    setFilterQuery('')
    setStrokeFilter(0)
    setAutoFilter(false)
    setJlptFilter(false)
    setAutoFilterUsed(false)
    setJlptFilterUsed(false)

    if (inheritGuess && previousAnswer !== nextTarget) {
      await submitGuess(previousAnswer, nextTarget)
    }
  }

  useEffect(() => {
    function handleHotbarKey(event: KeyboardEvent) {
      if (finished || isMatching) return
      if (event.isComposing || event.repeat) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (!/^[1-5]$/.test(event.key)) return

      const element = event.target

      if (
        element instanceof HTMLElement &&
        (element.isContentEditable ||
          element.matches('input, textarea, select')) &&
        element !== guessInputRef.current
      ) return

      const index = Number(event.key) - 1
      const kanji = hotbar[index]

      if (!kanji || guesses.includes(kanji)) return

      event.preventDefault()

      setInput(kanji)
      setError('')
      guessInputRef.current?.focus()
    }

    window.addEventListener('keydown', handleHotbarKey)

    return () => {
      window.removeEventListener('keydown', handleHotbarKey)
    }
  }, [hotbar, guesses, finished, isMatching])

  return (
    <div className="strokle-page">
      <div className="strokle-title-row">
        <h1>Strokle</h1>

        <button
          className="stats-toggle"
          onClick={() => setShowStats(true)}
          title="Statistics"
          aria-label="Open statistics"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <rect x="3" y="12" width="4" height="9" rx="1" />
            <rect x="10" y="7" width="4" height="14" rx="1" />
            <rect x="17" y="3" width="4" height="18" rx="1" />
          </svg>
        </button>
      </div>

      {showStats && (
        <div
          className="stats-overlay"
          onClick={() => setShowStats(false)}
        >
          <div
            className="stats-modal"
            onClick={event => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Strokle Statistics"
          >
            <button
              className="stats-close"
              onClick={() => setShowStats(false)}
              aria-label="Close statistics"
            >
              ×
            </button>

            <Suspense fallback={<p>Loading statistics...</p>}>
              <StatsPanel xpByKanji={xpByKanji} />
            </Suspense>
          </div>
        </div>
      )}

      <p className="strokle-subtitle">
        Every kanji tells a story. Piece it together.
      </p>

      <div className="strokle-difficulty">
        {difficulties.map((level) => (
          <button
            key={level}
            className={difficulty === level ? 'active' : ''}
            onClick={() => switchDifficulty(level)}
            disabled={isMatching}
          >
            {level}
          </button>
        ))}
      </div>
      <div
        className="strokle-shields"
        title={`${streakShields}${MAX_STREAK_SHIELDS} streak shields. Earn shields through blind solves.`}
        aria-label={`${streakShields} of ${MAX_STREAK_SHIELDS} streak shields`}
      >
        {Array.from({ length: MAX_STREAK_SHIELDS }, (_, index) => (
          <svg
            key={index}
            className={index < streakShields ? 'filled' : ''}
            width="22"
            height="22"
            viewBox="0 0 24 24"
          >
            <path
              d="M12 22s8-3.5 8-10V6l-8-4-8 4v6c0 6.5 8 10 8 10Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {index < streakShields && (
              <path
                d="m9 12 2 2 4-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>
        ))}
      </div>
      <div className={`strokle-game-layout ${finished ? 'finished' : ''}`}>
        <div className="strokle-board-section">
      <StrokleBoard
        guesses={guesses}
        guessColors={guessColors}
        hasSutegoma={hasSutegoma}
        xpByKanji={xpByKanji}
      />

      <div className="strokle-legend">
        <span><i className="legend-correct" /> Correct position</span>
        <span><i className="legend-misplaced" /> Wrong position</span>
        <span><i className="legend-absent" /> Not present</span>
      </div>

      {finished && (
        <h2 className="strokle-result">
          {won
            ? `正解！ Solved in ${guesses.length}/9`
            : `The answer was ${target}`}
          <div className="strokle-hints-used">
            Hints used: {revealedHints.length}/
            {hintsLoading || hintsFailed ? '…' : hintCount}
            <div className={`strokle-assists-earned ${won && assists === 0 ? 'blind' : ''}`}>
              {shieldResult && (
                <div className="strokle-shield-result">
                  {shieldResult.earned && '+1 Streak Shield'}
                  {shieldResult.consumed && 'Streak Protected · −1 Shield'}
                  {shieldResult.full && 'Streak Shields Full'}
                </div>
              )}
              {won && assists === 0
                ? 'Blind solve · 0 A'
                : `+${assists} A`}
            </div>
          </div>
        </h2>
      )}

      {finished && (
        <div className="strokle-xp-rewards">
          <div className="strokle-xp-label">
            KanjiDex Rewards
          </div>

          <div className="strokle-xp-total">
            +{totalXP} XP
          </div>

          <div className="strokle-xp-breakdown">
            {[
              {
                label: 'Kanji usage',
                xp: usageXP,
                description: '+3 XP for each manually guessed kanji.',
              },
              {
                label: 'Component matches',
                xp: componentXP,
                description: '+1 XP per matched component, regardless of position. Overlapping components are not counted twice.',
              },
              {
                label: 'Blind solve',
                xp: blindXP,
                description: '+3 XP to the target kanji for solving without assists.',
              },
              {
                label: 'Victory',
                xp: solveXP + victoryXP,
                description: '+7 XP to the target kanji for winning the game.',
              },
            ].map(({ label, xp, description }) => (
              <div
                className="strokle-xp-row"
                key={label}
              >
                <span
                  className="strokle-xp-category"
                  tabIndex={0}
                >
                  {label}
                  <span className="strokle-xp-tooltip">
                    {description}
                  </span>
                </span>
                <strong>+{xp}</strong>
              </div>
            ))}
          </div>
        </div>
      )}
      </div>
      <div className="strokle-hints">
        {!finished && (
            <p className="strokle-hints-title">
              Need a hint?
            </p>
          )}

        {!finished && (
          <div className="strokle-hint-buttons">
            {visibleHintOrder.map(index => {
              const revealed = revealedHints.includes(index)
              const item = vocabularyHint[index]

              return (
                <button
                  key={index}
                  className={revealed ? 'revealed' : ''}
                  disabled={revealed}
                  onClick={() =>
                    setRevealedHints(previous =>
                      previous.includes(index)
                        ? previous
                        : [...previous, index]
                    )
                  }
                >
                  {revealed ? (
                    <strong className="hint-word">
                      {item.word.replaceAll('□', '___')}
                    </strong>
                  ) : (
                    <>
                      <span className="hint-icon">?</span>
                      <small>+0.5 A</small>
                    </>
                  )}
                </button>
              )
            })}

            {hintsLoading ? (
              <p>Loading hints...</p>
            ) : hintsFailed ? (
              <button onClick={() => {
                setHintError(null)
                setHintRetry(previous => previous + 1)
              }}>
                Retry loading hints
              </button>
            ) : hintCount === 0 ? (
              <p>No hints available.</p>
            ) : null}
          </div>
        )}

        {finished && (
          <div className="strokle-hint-results">
            {finished && targetInfo && (
              <div className="strokle-answer-review">
                <div className="strokle-answer-kanji">
                  <KanjiGlyph
                    kanji={target}
                    groupColors={guessColors[target]}
                  />
                </div>

                <div className="strokle-answer-readings">
                  <p>
                    <span className="reading-label">音読み</span>

                    <strong>
                      {targetInfo.readings_on.map(reading =>
                        reading.replace(/[\u3041-\u3096]/g, char =>
                          String.fromCharCode(char.charCodeAt(0) + 0x60)
                        )
                      ).join('、') || '—'}
                    </strong>
                  </p>

                  <p>
                    <span className="reading-label">訓読み</span>

                    <span>
                      {targetInfo.readings_kun.length === 0 && '—'}

                      {targetInfo.readings_kun.map((reading, index) => {
                        const [stem, okurigana] = reading.split('.')

                        return (
                          <span key={index}>
                            {index > 0 && '、'}
                            <strong>{stem}</strong>
                            <span className="reading-okurigana">
                              {okurigana}
                            </span>
                          </span>
                        )
                      })}
                    </span>
                  </p>
                </div>
              </div>
            )}
            <div className="strokle-vocabulary-hint">
              {finished ? (
                <p className="strokle-review-heading">
                  Vocabulary review
                </p>
              ) : (
                <p>Vocabulary:</p>
              )}

              {hintsLoading ? (
                <p>Loading vocabulary...</p>
              ) : hintsFailed ? (
                <button onClick={() => {
                  setHintError(null)
                  setHintRetry(previous => previous + 1)
                }}>
                  Retry loading vocabulary
                </button>
              ) : vocabularyHint.length > 0 ? (
                vocabularyHint.map((item, index) =>
                  finished || revealedHints.includes(index) ? (
                    <div key={index} className="strokle-vocab-item">
                      {finished ? (
                        <>
                          <a
                            className="strokle-vocab-link"
                            href={`/dictionary?q=${encodeURIComponent(
                              item.word.replaceAll('□', target)
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ruby>
                              {item.word.replaceAll('□', target)}
                              <rt>{item.reading}</rt>
                            </ruby>
                          </a>

                          <span className="strokle-vocab-meaning">
                            {item.meaning}
                          </span>
                        </>
                      ) : (
                        <strong>
                          {item.word.replaceAll('□', '___')}
                        </strong>
                      )}
                    </div>
                  ) : null
                )
              ) : (
                <p>No vocabulary hints available.</p>
              )}
            </div>
          </div>
        )}

      {!finished && (
        <div className="strokle-input">
          <input
            ref={guessInputRef}
            type="text"
            placeholder="Enter a kanji..."
            value={input}
            onChange={(event) => {
              setInput(event.target.value)
              setError('')
            }}
            onKeyDown={(event) => {
              if (
                event.key === 'Enter' &&
                !event.nativeEvent.isComposing
              ) {
                submitGuess()
              }
            }}
            autoComplete="off"
            spellCheck={false}
          />

          <button
            onClick={() => submitGuess()}
            disabled={!input.trim() || isMatching}
          >
            Guess
          </button>
        </div>
      )}
      {hotbar.length > 0 && (
        <div className={`strokle-hotbar${finished ? ' finished' : ''}`}>
          {hotbar.map((kanji, index) => {
            const used = !!kanji && manualGuesses.includes(kanji)

            const earnedXP = used && kanji
              ? 3 + (rewardCounts[kanji] ?? 0)
                + (won && kanji === target
                  ? solveXP + blindXP + victoryXP
                  : 0)
              : 0

            return (
              <div
                className="strokle-hotbar-item"
                key={index}
              >
                <button
                  type="button"
                  className={`strokle-hotbar-slot${
                    kanji
                      ? ` kanji-prestige tier-${getKanjiTier(
                          xpByKanji[kanji] ?? 0
                        ).name.toLowerCase()}`
                      : ''
                  }${
                    kanji && guesses.includes(kanji)
                      ? ' used'
                      : ''
                  }${
                    !finished && kanji && input === kanji
                      ? ' selected'
                      : ''
                  }`}
                  disabled={
                    finished ||
                    !kanji ||
                    isMatching ||
                    guesses.includes(kanji)
                  }
                  onClick={() => {
                    if (!kanji || finished) return
                    setInput(kanji)
                    setError('')
                  }}
                >
                  <span className="strokle-hotbar-key">
                    {index + 1}
                  </span>
                  {kanji ?? '+'}
                </button>

                {finished && kanji && (
                  <span
                    className={`strokle-hotbar-xp${
                      earnedXP > 0 ? ' earned' : ''
                    }`}
                  >
                    +{earnedXP} XP
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
      {error && (
        <p className="strokle-error">{error}</p>
      )}
      </div>
    </div>



      {finished && (
        <div className="strokle-result">

          <button onClick={() => newGame(difficulty, won)}>
            Play Again
          </button>
        </div>
      )}

      <Suspense fallback={
        <div className="strokle-bank-loading">
          Loading Component Bank...
        </div>
      }>

      <RadicalBank
        key={gameId}
        manualSelected={manualSelected}
        setSelectedComponents={setSelectedComponents}
        manualExcluded={manualExcluded}
        setExcludedComponents={setExcludedComponents}
        query={filterQuery}
        setQuery={setFilterQuery}
        strokeFilter={strokeFilter}
        setStrokeFilter={setStrokeFilter}
        autoFilter={autoFilter}
        jlptFilter={jlptFilter}
        onAutoFilterChange={enabled => {
          setAutoFilter(enabled)
          if (enabled && !finished) setAutoFilterUsed(true)
        }}
        onJlptFilterChange={enabled => {
          setJlptFilter(enabled)
          if (enabled && !finished) setJlptFilterUsed(true)
        }}
        statuses={componentStatuses}
        guesses={guesses}
        answerPool={getAnswerPool(difficulty)}
        onSelectKanji={
          finished || isMatching
            ? undefined
            : kanji => {
                setInput(kanji)
                setError('')
              }
        }
        autoFilterUsed={autoFilterUsed}
        jlptFilterUsed={jlptFilterUsed}
      />
      </Suspense>
    </div>
  )
}
export default Strokle
