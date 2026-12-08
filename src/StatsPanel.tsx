import { useState } from 'react'
import {
  getStats,
  getGameHistory,
  getGameAssists,
  MAX_STREAK_SHIELDS,
} from './strokleStats'
import StrokleBoard from './StrokleBoard'
import type { Difficulty } from './strokleStats'
import './StatsPanel.css'

type StatsFilter = Difficulty | 'Overall'

const filters: StatsFilter[] = [
  'Overall', 'N5', 'N4', 'N3', 'N2', 'N1', 'All'
]

type StatsPanelProps = {
  xpByKanji?: Record<string, number>
}

export default function StatsPanel({
  xpByKanji = {},
}: StatsPanelProps) {
  const [filter, setFilter] =
    useState<StatsFilter>('Overall')

  const stats = getStats(
    filter === 'Overall' ? undefined : filter
  )

  const maxCount = Math.max(1, ...stats.distribution)
  const recentGames = getGameHistory()
    .filter(game =>
      filter === 'Overall' || game.difficulty === filter
    )
    .sort((a, b) => b.completedAt - a.completedAt)
    .slice(0, 5)

  const metrics = [
    ['Games played', stats.played,
      'Total number of completed games.'],

    ['Win rate', `${stats.winRate.toFixed(1)}%`,
      'Percentage of completed games won.'],

    ['K/D ratio', stats.kdRatio.toFixed(2),
      'Wins divided by losses. If you have no losses, the divisor is 1.'],

    ['Avg. guesses', stats.averageGuesses.toFixed(1),
      'Average guesses per successful solve, excluding 捨て駒.'],

    ['Current streak', stats.currentStreak,
      'Current win streak. Protected losses do not reset it.'],

    ['Best streak', stats.bestStreak,
      'Highest win streak achieved, including streak protection.'],

    ['Blind solves', stats.soloWins,
      'Games won without any assists. Each earns one streak shield.'],

    ['Streak shields',
      `${stats.streakShields}/${MAX_STREAK_SHIELDS * (filter === 'Overall' ? filters.length - 1 : 1)}`,
      'Earn one shield per blind solve, up to three per difficulty. Losing consumes a shield instead of resetting your streak.'],

    ['Unique kanji used', stats.uniqueKanjiUsed,
      'Number of distinct kanji manually guessed across all completed games.'],
  ]

  return (
    <div className="stats-panel">
      <h2>Strokle Statistics</h2>

      <div className="stats-filters">
        {filters.map(level => (
          <button
            key={level}
            className={filter === level ? 'active' : ''}
            onClick={() => setFilter(level)}
          >
            {level}
          </button>
        ))}
      </div>

      <div className="stats-kda">
        <div
          className="stats-kills stats-tooltip"
          tabIndex={0}
          data-tooltip="Total number of games won."
          aria-label={`${stats.wins} kills: Games won.`}
        >
          <strong>{stats.wins}</strong>
          <span>K</span>
        </div>

        <span className="stats-slash">/</span>

        <div
          className="stats-deaths stats-tooltip"
          tabIndex={0}
          data-tooltip="Total number of games lost."
          aria-label={`${stats.losses} deaths: Games lost.`}
        >
          <strong>{stats.losses}</strong>
          <span>D</span>
        </div>

        <span className="stats-slash">/</span>

        <div
          className="stats-assists stats-tooltip"
          tabIndex={0}
          data-tooltip="Total assists across completed games. Vocabulary hints: +0.5 A each. Auto-filter: +1 A. JLPT filter: +2 A. Manual filtering is free."
          aria-label={`${stats.assists} assists: Hints used.`}
        >
          <strong>{stats.assists}</strong>
          <span>A</span>
        </div>
      </div>

      <div className="stats-metrics">
        {metrics.map(([label, value, description]) => (
          <div
            className="stats-metric stats-tooltip"
            key={label}
            tabIndex={0}
            data-tooltip={description}
            aria-label={`${label}: ${value}. ${description}`}
          >
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <h3
        className="stats-tooltip"
        tabIndex={0}
        data-tooltip="Number of wins by guess count, excluding 捨て駒."
        aria-label="Guess distribution: Wins by guess count, excluding 捨て駒."
      >
        Guess Distribution
      </h3>

      <div className="stats-distribution">
        {stats.distribution.map((count, index) => (
          <div className="stats-distribution-row" key={index}>
            <span>{index + 1}</span>

            <div className="stats-bar-track">
              <div
                className="stats-bar"
                style={{
                  width: `${count / maxCount * 100}%`
                }}
              />
            </div>

            <span>{count}</span>
          </div>
        ))}
      </div>

      <h3>Recent Games</h3>

      <div className="stats-recent-games">
        {recentGames.map(game => (
          <div
            className="stats-recent-game"
            key={game.id}
          >
            <div className="stats-recent-difficulty">
              {game.difficulty}
            </div>

            {game.boardSnapshot ? (
              <StrokleBoard
                guesses={game.boardSnapshot.guesses}
                guessColors={game.boardSnapshot.guessColors}
                hasSutegoma={game.boardSnapshot.hasSutegoma}
                xpByKanji={xpByKanji}
                mini
              />
            ) : (
              <div className="stats-recent-unavailable">
                {game.target}
              </div>
            )}

            <div className={
              `stats-recent-result ${game.won ? 'won' : 'lost'}`
            }>
              {game.won ? 'WIN' : 'LOSS'}
            </div>

            <div className="stats-recent-kda">
              {game.guesses}G · {getGameAssists(game)}A
            </div>
          </div>
        ))}
      </div>

      {recentGames.length === 0 && (
        <p className="stats-recent-empty">
          No completed games yet.
        </p>
      )}
    </div>
  )
}