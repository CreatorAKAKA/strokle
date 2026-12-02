import { useState } from 'react'
import { getStats } from './strokleStats'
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
      'Current number of consecutive wins.'],

    ['Best streak', stats.bestStreak,
      'Highest number of consecutive wins achieved.'],

    ['Blind solves', stats.soloWins,
      'Games won without using any hints.'],

    ['Unique kanji used', stats.uniqueKanjiUsed,
      'Number of distinct kanji manually guessed in completed games, excluding 捨て駒.'],

    ['Unique kanji solved', stats.uniqueKanjiSolved,
      'Number of distinct target kanji successfully solved.'],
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
          data-tooltip="Total individual hints used across completed games."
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