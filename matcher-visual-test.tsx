import { createRoot } from 'react-dom/client'
import KanjiGlyph from './src/KanjiGlyph'
import { matchVGKanji } from './src/strokleMatcher'

type GlyphStatus =
  | 'correct'
  | 'misplaced'
  | 'nested'
  | 'absent'
  | 'neutral'

const tests = [
  ['濃', '量'],
  ['農', '日'],
  ['曲', '日'],
  ['術', '行'],
  ['武', '弋'],
  ['森', '木'],
  ['歌', '丁'],
  ['箋', '弋'],
  ['巨', '匚'],
  ['典', '日'],
  ['豊', '日'],
  ['遭', '日'],
  ['欄', '日'],
  ['槽', '日'],
  ['曹', '日'],
  ['艶', '日'],
]

async function run() {
  const cards = []

  for (const [guess, target] of tests) {
    const matches = await matchVGKanji(guess, target)

    const strokeColors: Record<string, GlyphStatus> = {}

    for (const match of matches) {
      if (match.status === 'absent') continue

      for (const strokeId of match.strokeIds) {
        if (!strokeColors[strokeId]) {
          strokeColors[strokeId] = match.status
        }
      }
    }

    cards.push(
      <div className="test-card" key={`${guess}-${target}`}>
        <h3>{guess} → {target}</h3>

        <div className="test-glyphs">
          <KanjiGlyph
            kanji={guess}
            groupColors={strokeColors}
          />

          <KanjiGlyph
            kanji={target}
          />
        </div>
      </div>
    )
  }

  createRoot(
    document.getElementById('visual-tests')!
  ).render(<>{cards}</>)
}

run()