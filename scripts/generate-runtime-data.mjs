import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(
  new URL('../src/data/', import.meta.url)
)

const structureSizes = {
  '⿰': 2, '⿱': 2,
  '⿲': 3, '⿳': 3,
  '⿴': 2, '⿵': 2,
  '⿶': 2, '⿷': 2,
  '⿸': 2, '⿹': 2,
  '⿺': 2, '⿻': 2,
}

function validIds(ids) {
  let remaining = 1

  for (const character of ids) {
    if (remaining === 0) return false

    remaining--
    remaining += structureSizes[character] ?? 0
  }

  return remaining === 0
}

const rawIds = fs.readFileSync(
  path.join(root, 'ids.txt'),
  'utf8'
)

const kanjiData = {}

for (const line of rawIds.split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue

  const [, character, ...variants] =
    line.trim().split('\t')

  if (!character || !variants.length) continue
  if (!/^\p{Unified_Ideograph}$/u.test(character)) continue

  const preferred =
    variants.find(variant => /\[[^\]]*J[^\]]*\]/.test(variant))
    ?? variants[0]

  const ids = preferred.replace(/\[[^\]]*\]/g, '').trim()

  if (!ids || ids.includes('&')) continue

  kanjiData[character] = ids
}

const validKanji = Object.keys(kanjiData)
  .filter(kanji => validIds(kanjiData[kanji]))

fs.writeFileSync(
  path.join(root, 'valid-kanji.txt'),
  validKanji.join('')
)

const hints = JSON.parse(
  fs.readFileSync(
    path.join(root, 'strokle-hints.json'),
    'utf8'
  )
)

const buckets = Array.from(
  { length: 32 },
  () => ({})
)

const eligible = []

for (const [kanji, entry] of Object.entries(hints)) {
  buckets[kanji.codePointAt(0) % 32][kanji] = entry

  if (entry.vocabulary?.length === 4) {
    eligible.push(kanji)
  }
}

const bucketDir = path.join(root, 'hint-buckets')

fs.mkdirSync(bucketDir, { recursive: true })

buckets.forEach((bucket, index) => {
  fs.writeFileSync(
    path.join(bucketDir, `${index}.json`),
    JSON.stringify(bucket)
  )
})

fs.writeFileSync(
  path.join(root, 'hint-eligible.json'),
  JSON.stringify(eligible)
)

process.stdout.write(
  `Valid kanji: ${validKanji.length}\n` +
  `Eligible hints: ${eligible.length}\n` +
  `Hint buckets: ${buckets.length}\n`
)