import KanjiGlyph from './KanjiGlyph'
import type { MatchStatus } from './strokleMatcher'

type StrokleBoardProps = {
  guesses: string[]
  guessColors: Record<string, Record<string, MatchStatus>>
  mini?: boolean
  hasSutegoma?: boolean
}

export default function StrokleBoard({
  guesses,
  guessColors,
  mini = false,
  hasSutegoma = false,
}: StrokleBoardProps) {
  return (
    <div className={`strokle-board${mini ? ' mini' : ''}`}>
      {Array.from({ length: 9 }, (_, index) => {
        const guess = guesses[index]
        const inherited = hasSutegoma && index === 0 && !!guess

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
