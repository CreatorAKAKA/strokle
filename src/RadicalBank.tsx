import { useMemo } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import './RadicalBank.css'
import type { MatchStatus } from './strokleMatcher'
import {
  getComponentInfo,
  getComponentFrequency,
  matchesComponent,
  findKanjiByComponents,
  getCompatibleComponents,
  getComponentCandidates,
  allJoyoKanji,
} from './radicalData'
import ComponentGlyph from './ComponentGlyph'

const statusPriority: Record<string, number> = {
  correct: 3,
  misplaced: 2,
  absent: 1,
  nested: 0,
}

function RadicalBank({
  statuses = {},
  guesses = [],
  answerPool = [],
  onSelectKanji,
  autoFilter,
  jlptFilter,
  onAutoFilterChange,
  onJlptFilterChange,
  autoFilterUsed,
  jlptFilterUsed,
  manualSelected,
  setSelectedComponents,
  manualExcluded,
  setExcludedComponents,
  query,
  setQuery,
  strokeFilter,
  setStrokeFilter,
}: {
  statuses?: Record<string, MatchStatus>
  guesses?: string[]
  answerPool?: string[]
  onSelectKanji?: (kanji: string) => void
  autoFilter: boolean
  jlptFilter: boolean
  onAutoFilterChange: (enabled: boolean) => void
  onJlptFilterChange: (enabled: boolean) => void
  autoFilterUsed: boolean
  jlptFilterUsed: boolean
  manualSelected: string[]
  setSelectedComponents: Dispatch<SetStateAction<string[]>>
  manualExcluded: string[]
  setExcludedComponents: Dispatch<SetStateAction<string[]>>
  query: string
  setQuery: Dispatch<SetStateAction<string>>
  strokeFilter: number
  setStrokeFilter: Dispatch<SetStateAction<number>>
}) {

  const selectedComponents = autoFilter
    ? Object.keys(statuses).filter(character =>
        statuses[character] === 'correct' ||
        statuses[character] === 'misplaced'
      )
    : manualSelected

  const excludedComponents = autoFilter
    ? Object.keys(statuses).filter(character =>
        statuses[character] === 'absent'
      )
    : manualExcluded

  const hasFilters =
    autoFilter ||
    jlptFilter ||
    selectedComponents.length > 0 ||
    excludedComponents.length > 0

  const matchingKanji = useMemo(() => {
    const candidates =
      selectedComponents.length === 0 &&
      excludedComponents.length === 0
        ? hasFilters ? allJoyoKanji : []
        : findKanjiByComponents(
            selectedComponents,
            excludedComponents
          )

    const pool = new Set(answerPool)

    return candidates.filter(kanji =>
      (!jlptFilter || pool.has(kanji)) &&
      (!autoFilter || !guesses.includes(kanji))
    )
  }, [
    selectedComponents,
    excludedComponents,
    autoFilter,
    jlptFilter,
    guesses,
    answerPool,
    hasFilters,
  ])

  const compatibleComponents = useMemo(() => {
    const components = getCompatibleComponents(
      selectedComponents,
      excludedComponents
    )

    if (!autoFilter && !jlptFilter) return components

    const remaining = new Set(matchingKanji)

    return components.filter(character =>
      getComponentCandidates(character).some(
        kanji => remaining.has(kanji)
      )
    )
  }, [
    selectedComponents,
    excludedComponents,
    autoFilter,
    jlptFilter,
    hasFilters,
    matchingKanji,
  ])


  function toggleComponent(character: string) {
    if (autoFilter) return
    setSelectedComponents(previous =>
      previous.includes(character)
        ? previous.filter(c => c !== character)
        : [...previous, character]
    )

    setQuery('')
    setStrokeFilter(0)
  }

  function toggleExcludedComponent(character: string) {
    if (autoFilter) return
    setExcludedComponents(previous =>
      previous.includes(character)
        ? previous.filter(c => c !== character)
        : [...previous, character]
    )

    setQuery('')
    setStrokeFilter(0)
  }

  function switchComponent(character: string) {
    toggleComponent(character)
    toggleExcludedComponent(character)
  }

  const sortedComponents = compatibleComponents
    .filter(character => {
      const info = getComponentInfo(character)

      const matchesStroke =
        strokeFilter === 0 ||
        (strokeFilter === 9
          ? (info.strokes ?? 0) >= 9
          : info.strokes === strokeFilter)

      return (
        matchesStroke &&
        matchesComponent(character, query)
      )
    })
    .sort((a, b) => {
      const priority =
        (statusPriority[statuses[b]] ?? 0) -
        (statusPriority[statuses[a]] ?? 0)

      if (priority !== 0) return priority

      return (
        getComponentFrequency(b) -
        getComponentFrequency(a)
      )
    })

  function getTooltip(character: string) {
    const info = getComponentInfo(character)

    return [
      character.split(':')[0],
      info.names.join('・') ||
        info.readings.join('・'),
      info.meanings.join(' · '),
      info.strokes !== null
        ? `${info.strokes} strokes`
        : '',
      `${info.frequency} kanji`,
    ].filter(Boolean).join('\n')
  }

  function renderComponent(component: string) {
    return (
      <button
        key={component}
        aria-label={`Select ${component}`}
        title={getTooltip(component)}
        className={[
          'radical-key',
          statuses[component] ?? '',
        ].join(' ')}
        onClick={() => toggleComponent(component)}
        onContextMenu={event => {
          event.preventDefault()
          toggleExcludedComponent(component)
        }}
      >
        <ComponentGlyph character={component} />
      </button>
    )
  }

  return (
    <div className="radical-bank">
      <div className="radical-bank-header">
        <h3>Component Bank</h3>
      </div>

      <div className="radical-bank-layout">
        <div className="radical-bank-controls">
          <input
            className="radical-search"
            placeholder="Search component, meaning, reading..."
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
          <div className="component-click-guide">
            <span className="component-click-include">
              Left-click: Include
            </span>
            <span className="component-click-exclude">
              Right-click: Exclude
            </span>
          </div>

          <div className="radical-section-label radical-filter-header">
            <span>Stroke count</span>
            <span>{sortedComponents.length} components</span>
          </div>

          <div className="radical-stroke-filters">
            {Array.from({ length: 10 }, (_, i) => i).map(count => (
              <button
                key={count}
                className={strokeFilter === count ? 'active' : ''}
                onClick={() => setStrokeFilter(count)}
              >
                {count === 0 ? 'All' : count === 9 ? '9+' : count}
              </button>
            ))}
          </div>

          <div className="radical-bank-grid expanded">
            {sortedComponents.map(renderComponent)}
          </div>

          {sortedComponents.length === 0 && (
            <div className="radical-empty">
              No matching components
            </div>
          )}
        </div>

        <div className="radical-lookup">
          <div className="radical-filter-toggles">
            <button
              className={`radical-switch ${autoFilter ? 'active' : ''}`}
              onClick={() => onAutoFilterChange(!autoFilter)}
              aria-pressed={autoFilter}
            >
              <span>Auto-filter</span>
              <span className={`radical-assist-label ${autoFilterUsed ? 'used' : ''}`}>
                {autoFilterUsed ? '✓ Used' : '+1 A'}
              </span>
              <span className="radical-switch-track" />
            </button>

            <button
              className={`radical-switch ${jlptFilter ? 'active' : ''}`}
              onClick={() => onJlptFilterChange(!jlptFilter)}
              aria-pressed={jlptFilter}
            >
              <span>JLPT filter</span>
              <span className={`radical-assist-label ${jlptFilterUsed ? 'used' : ''}`}>
                {jlptFilterUsed ? '✓ Used' : '+2 A'}
              </span>
              <span className="radical-switch-track" />
            </button>
          </div>
          <div className="radical-filter-header">
            <span>Selected components</span>

            <button
              className="radical-clear-selection"
              disabled={!hasFilters || autoFilter}
              onClick={() => {
                setSelectedComponents([])
                setExcludedComponents([])
                setQuery('')
                setStrokeFilter(0)
              }}
            >
              Clear all
            </button>
          </div>

          {hasFilters ? (
            <>
              <div className="radical-selected-components">
                {selectedComponents.map(character => (
                  <button
                    key={character}
                    title={getTooltip(character)}
                    className="radical-selected-chip"
                    onClick={() => switchComponent(character)}
                    disabled={autoFilter}
                  >
                    <ComponentGlyph character={character} />
                    {!autoFilter && (
                      <span
                        onClick={event => {
                          event.stopPropagation()
                          toggleComponent(character)
                        }}
                      >
                        ×
                      </span>
                    )}
                  </button>
                ))}

                {excludedComponents.map(character => (
                  <button
                    key={character}
                    title={getTooltip(character)}
                    className="radical-selected-chip excluded"
                    onClick={() => switchComponent(character)}
                  >
                    <ComponentGlyph character={character} />
                    {!autoFilter && (
                      <span
                        onClick={event => {
                          event.stopPropagation()
                          toggleExcludedComponent(character)
                        }}
                      >
                        ×
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="radical-section-label">
                Matching kanji - {matchingKanji.length}
              </div>

              <div className="radical-example-grid">
                {matchingKanji.map(kanji => (
                  <button
                    key={kanji}
                    className="radical-kanji-button"
                    onClick={() => onSelectKanji?.(kanji)}
                    disabled={!onSelectKanji}
                  >
                    {kanji}
                  </button>
                ))}
              </div>

              {matchingKanji.length === 0 && (
                <div className="radical-empty">
                  No matching kanji
                </div>
              )}
            </>
          ) : (
            <div className="radical-lookup-placeholder">
              Select components to find matching kanji
            </div>
          )}
        </div>
      </div>
    </div>
  )

}

export default RadicalBank