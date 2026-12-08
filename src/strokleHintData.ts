export type TargetHints = {
  radical: string | null
  vocabulary: {
    word: string
    reading: string
    meaning: string
  }[]
}

type HintBucket = Record<string, TargetHints>

const loaders = import.meta.glob<HintBucket>(
  './data/hint-buckets/*.json',
  { import: 'default' }
)

const cache = new Map<number, Promise<HintBucket>>()

export async function loadTargetHints(
  kanji: string
): Promise<TargetHints | null> {
  const code = kanji.codePointAt(0)

  if (code === undefined) return null

  const bucket = code % 32

  let pending = cache.get(bucket)

  if (!pending) {
    const loader = loaders[
      `./data/hint-buckets/${bucket}.json`
    ]

    if (!loader) return null

    pending = loader().catch(error => {
      cache.delete(bucket)
      throw error
    })

    cache.set(bucket, pending)
  }

  const data = await pending

  return data[kanji] ?? null
}