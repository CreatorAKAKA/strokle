import { useState } from 'react'
import { getStats, MAX_STREAK_SHIELDS } from './strokleStats'
import type { Difficulty } from './strokleStats'
import './StatsPanel.css'

type StatsFilter = Difficulty | 'Overall'

const filters: StatsFilter[] = [
  'Overall', 'N5', 'N4', 'N3', 'N2', 'N1', 'All'
]

export default function StatsPanel() {
  const [filter, setFilter] =
    useState<StatsFilter>('Overall')

  const stats = getStats(
    filter === 'Overall' ? undefined : filter
  )

  const maxCount = Math.max(1, ...stats.distribution)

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
      'Number of distinct kanji manually guessed in completed games, excluding 捨て駒.'],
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
          data-tooltip="Total assists across completed games. Vocabulary hints: +1 A each. Auto-filter: +1 A. JLPT filter: +2 A. Manual filtering is free."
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
    </div>
  )
}