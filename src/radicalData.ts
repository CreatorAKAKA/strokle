import rawRadicals from './data/radicals.json'
import rawJoyo from './data/joyo.json'
import rawComponents from './data/components.json'


export type RadicalEntry = {
  id: number
  character: string
  original_character: string
  kangxi_number: number | null
  family_id: number
  parent_id: number | null
  strokes: number
  meaning: string
  name: string
  romaji: string
  position: string
  importance: string
}

type KanjiMetadata = {
  strokes: number
  meanings: string[]
  readings_on: string[]
  readings_kun: string[]
}

type ComponentMetadata = {
  strokes: number
  stroke_counts: number[]
  kanji: string[]
}

export const componentIndex =
  rawComponents as Record<string, ComponentMetadata>

export const strokleComponents = Object.keys(componentIndex)

export function getComponentFrequency(character: string) {
  return componentIndex[character]?.kanji.length ?? 0
}

export const radicals: RadicalEntry[] = rawRadicals

const joyo = rawJoyo as Record<string, KanjiMetadata>
export const allJoyoKanji = Object.keys(joyo)

export const radicalIndex = new Map<string, RadicalEntry[]>()

for (const radical of radicals) {
  const entries = radicalIndex.get(radical.character) ?? []

  entries.push(radical)

  radicalIndex.set(radical.character, entries)
}

export const radicalCharacters = Array.from(radicalIndex.keys())

const strokeOverrides: Record<string, number> = {
  'CDP-8CB8': 4,
  '𢦏': 6,
}

export function getComponentInfo(character: string) {
  const baseCharacter = character.split(':')[0]
  const isVariant = character !== baseCharacter

  const entries = radicals.filter(entry =>
    entry.character === baseCharacter ||
    entry.original_character === baseCharacter
  )

  const kanji = joyo[baseCharacter]
  const component = componentIndex[character]

  return {
    character,
    radicals: entries,

    strokes:
      (isVariant ? component?.strokes : undefined) ??
      strokeOverrides[character] ??
      entries[0]?.strokes ??
      kanji?.strokes ??
      component?.strokes ??
      null,

    meanings: Array.from(new Set([
      ...entries.map(entry => entry.meaning),
      ...(kanji?.meanings ?? []),
    ].map(meaning => meaning.trim().toLowerCase())))
      .filter(Boolean),

    names: Array.from(new Set(
      entries.map(entry => entry.name)
    )),

    readings: Array.from(new Set([
      ...(kanji?.readings_on ?? []),
      ...(kanji?.readings_kun ?? []),
    ])),

    kanji: component?.kanji ?? [],
    frequency: component?.kanji.length ?? 0,
  }
}

export function matchesComponent(
  character: string,
  query: string
): boolean {
  const info = getComponentInfo(character)
  const normalized = query.trim().normalize('NFKC').toLowerCase()

  const searchable = [
    character,
    ...info.meanings,
    ...info.names,
    ...info.readings,
    ...info.radicals.map(entry => entry.romaji),
    ...info.radicals.map(entry => entry.original_character),
  ]

  return searchable.some(value =>
    value.normalize('NFKC').toLowerCase().includes(normalized)
  )
}

export function getComponentCandidates(character: string): string[] {
  const candidates = componentIndex[character]?.kanji ?? []

  return Object.hasOwn(joyo, character)
    ? [...new Set([character, ...candidates])]
    : candidates
}

export function findKanjiByComponents(
  included: string[],
  excluded: string[] = []
): string[] {
  if (included.length === 0 && excluded.length === 0) {
    return []
  }

  const candidates = included.length > 0
    ? getComponentCandidates(included[0])
    : Object.keys(joyo)

  const requiredSets = included.map(character =>
    new Set(getComponentCandidates(character))
  )

  const excludedSets = excluded.map(character =>
    new Set(getComponentCandidates(character))
  )

  return candidates.filter(kanji =>
    requiredSets.every(set => set.has(kanji)) &&
    excludedSets.every(set => !set.has(kanji))
  )
}

export function getCompatibleComponents(
  included: string[],
  excluded: string[] = []
): string[] {
  if (included.length === 0 && excluded.length === 0) {
    return strokleComponents
  }

  const matchingKanji = new Set(
    findKanjiByComponents(included, excluded)
  )

  return strokleComponents.filter(character =>
    !included.includes(character) &&
    !excluded.includes(character) &&
    getComponentCandidates(character).some(
      kanji => matchingKanji.has(kanji)
    )
  )
}