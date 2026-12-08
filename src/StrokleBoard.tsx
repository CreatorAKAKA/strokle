import KanjiGlyph from './KanjiGlyph'
import type { MatchStatus } from './strokleMatcher'
import { getKanjiTier } from './kanjiTiers'
import './kanjiTiers.css'

type StrokleBoardProps = {
  guesses: string[]
  guessColors: Record<string, Record<string, MatchStatus>>
  mini?: boolean
  hasSutegoma?: boolean
  xpByKanji?: Record<string, number>
}

export default function StrokleBoard({
  guesses,
  guessColors,
  mini = false,
  hasSutegoma = false,
  xpByKanji = {},
}: StrokleBoardProps) {
  return (
    <div className={`strokle-board${mini ? ' mini' : ''}`}>
      {Array.from({ length: 9 }, (_, index) => {
        const guess = guesses[index]
        const inherited = hasSutegoma && index === 0 && !!guess

        const tier = getKanjiTier(
          guess ? xpByKanji[guess] ?? 0 : 0
        )

        return (
          <div
            className={`strokle-row${inherited ? ' sutegoma' : ''}`}
            key={index}
            title={inherited ? '捨て駒' : undefined}
          >
            {guess ? (
              <KanjiGlyph
                kanji={guess}
                groupColors={guessColors[guess]}
                className={
                  inherited
                    ? ''
                    : `kanji-prestige tier-${tier.name.toLowerCase()}`
                }
              />
            ) : (
              <div className="strokle-empty-glyph" />
            )}
          </div>
        )
      })}
    </div>
  )
}