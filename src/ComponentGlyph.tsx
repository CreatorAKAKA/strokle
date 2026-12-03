import { useLayoutEffect, useRef, useState } from 'react'
import rawGlyphs from './data/component-glyphs.json'

type GlyphData = {
  source: string
  paths: string[]
}

const glyphs = rawGlyphs as Record<string, GlyphData>

function ComponentGlyph({
  character,
}: {
  character: string
}) {
  const groupRef = useRef<SVGGElement>(null)

  const [viewBox, setViewBox] = useState('0 0 109 109')

  const glyph = glyphs[character]

  useLayoutEffect(() => {
    if (!groupRef.current) return

    const bounds = groupRef.current.getBBox()

    const size = Math.max(
      bounds.width,
      bounds.height,
      1
    ) * 1.25

    const x = bounds.x + bounds.width / 2 - size / 2
    const y = bounds.y + bounds.height / 2 - size / 2

    setViewBox(`${x} ${y} ${size} ${size}`)
  }, [character])

  if (!glyph) return <span>{character}</span>

  return (
    <svg
      className="component-glyph"
      viewBox={viewBox}
      aria-hidden="true"
    >
      <g ref={groupRef}>
        {glyph.paths.map((path, index) => (
          <path
            key={index}
            d={path}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
    </svg>
  )
}

export default ComponentGlyph