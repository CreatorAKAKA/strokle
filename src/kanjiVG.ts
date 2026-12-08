import componentOverrides from './data/component-overrides.json'

const svgFiles = import.meta.glob<string>(
  './data/kanji/*.svg',
  {
    query: '?raw',
    import: 'default',
  }
)

const namespace = 'http://kanjivg.tagaini.net'

const splitInstanceOverrides: Record<string, string> =
  componentOverrides.splitInstances

const componentStrokeOverrides: Record<string, string[]> =
  componentOverrides.additionalStrokes

const strokeVariants: Record<string, number[]> =
  componentOverrides.strokeVariants

function getComponentKey(
  character: string,
  strokes: number
): string {
  return strokeVariants[character]?.includes(strokes)
    ? `${character}:${strokes}`
    : character
}

export type VGComponent = {
  id: string
  character: string
  strokeIds: string[]
  bounds: {
    x: number
    y: number
    width: number
    height: number
  }
}

const svgCache = new Map<string, Promise<string>>()

export async function loadKanjiSvg(kanji: string) {
  const code = kanji.codePointAt(0)
    ?.toString(16)
    .padStart(5, '0')

  const loader = svgFiles[`./data/kanji/${code}.svg`]

  if (!loader) return null

  let pending = svgCache.get(kanji)

  if (!pending) {
    pending = loader().catch(error => {
      svgCache.delete(kanji)
      throw error
    })

    svgCache.set(kanji, pending)
  }

  return pending
}

export async function getVGComponents(
  kanji: string
): Promise<VGComponent[]> {
  const rawSvg = await loadKanjiSvg(kanji)

  if (!rawSvg) return []

  const parsed = new DOMParser().parseFromString(
    rawSvg,
    'image/svg+xml'
  )

  const svg = document.importNode(
    parsed.documentElement,
    true
  ) as unknown as SVGSVGElement

  svg.style.position = 'absolute'
  svg.style.visibility = 'hidden'
  svg.style.pointerEvents = 'none'

  document.body.appendChild(svg)

  try {
    const groups = Array.from(svg.querySelectorAll('g'))
      .filter(group =>
        group.getAttributeNS(namespace, 'element')
      )

    const mergedGroups = new Map<string, SVGGElement[]>()

    for (const group of groups) {
      const character =
        group.getAttributeNS(namespace, 'element') ?? ''

      const id = group.getAttribute('id') ?? ''
      const part = group.getAttributeNS(namespace, 'part')
      const number =
        group.getAttributeNS(namespace, 'number') ?? ''

      if (!id || !character) continue

      const instance =
        splitInstanceOverrides[id] ?? number

      const key = part
        ? `split:${character}:${instance}`
        : id

      const existing = mergedGroups.get(key) ?? []

      existing.push(group)
      mergedGroups.set(key, existing)
    }

    return Array.from(mergedGroups.values()).map(parts => {
      const first = parts[0]

      const strokeIds = new Set<string>()

      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity

      for (const part of parts) {
        const bounds = part.getBBox()

        minX = Math.min(minX, bounds.x)
        minY = Math.min(minY, bounds.y)
        maxX = Math.max(maxX, bounds.x + bounds.width)
        maxY = Math.max(maxY, bounds.y + bounds.height)

        for (const path of part.querySelectorAll('path')) {
          const id = path.getAttribute('id')

          if (id) strokeIds.add(id)
        }
      }
      const componentId = first.getAttribute('id') ?? ''

      for (const strokeId of
        componentStrokeOverrides[componentId] ?? []) {

        const path = svg.getElementById(strokeId)

        if (!(path instanceof SVGPathElement)) continue

        strokeIds.add(strokeId)

        const bounds = path.getBBox()

        minX = Math.min(minX, bounds.x)
        minY = Math.min(minY, bounds.y)
        maxX = Math.max(maxX, bounds.x + bounds.width)
        maxY = Math.max(maxY, bounds.y + bounds.height)
      }
      const character =
        first.getAttributeNS(namespace, 'element') ?? ''

      return {
        id: first.getAttribute('id') ?? '',
        character: getComponentKey(character, strokeIds.size),
        strokeIds: Array.from(strokeIds),
        bounds: {
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
        },
      }
    })
  } finally {
    svg.remove()
  }
}

