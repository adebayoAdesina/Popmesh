import { lineCount, isCurve, type OutlinePoint } from '@core/curve'
import type { PopmeshConfig, SideConfig, Spot } from '@core/config'
import { noAdjustment, sidesOf, sizeOf, usesOutline, type SceneObject, type SideName } from '@core/scene'
import type { Picture } from './picture'

const round = (value: number, places = 4) => Number(value.toFixed(places)) || 0

function outlineOn(points: OutlinePoint[], { width, height }: Picture) {
  const spot = (x: number, y: number) => `${round(x / width)} ${round(y / height)}`
  const lines = Array.from({ length: lineCount(points, true) }, (_, line) => {
    const start = points[line]
    const end = points[(line + 1) % points.length]
    if (isCurve(points, line)) {
      const [first, second] = [start.out!, end.in!]
      return `C${spot(start.x + first.x, start.y + first.y)} ${spot(end.x + second.x, end.y + second.y)} ${spot(end.x, end.y)}`
    }
    // Closing the path draws the last straight line.
    return line === points.length - 1 ? '' : `L${spot(end.x, end.y)}`
  })
  return `M${spot(points[0].x, points[0].y)}${lines.join('')}Z`
}

export function sourceOf(picture: Picture) {
  // These characters mean something else in a web address.
  return picture.link ?? `/${picture.fileName.replace(/[%#?]/g, encodeURIComponent)}`
}

export function toConfig(object: SceneObject, pictures: Picture[]): PopmeshConfig {
  const findPicture = (id: string) => pictures.find((picture) => picture.id === id)!

  function describe(side: SideName): SideConfig {
    const { kind, colour, pictureId, corners, adjustment } = object.sides[side]
    if (kind === 'match') return { type: 'average' }
    if (kind === 'colour') return { type: 'color', color: colour }
    if (kind !== 'picture') return { type: kind }

    const picture = findPicture(pictureId)
    const described: SideConfig = { type: 'picture', src: sourceOf(picture) }
    if (usesOutline(object, side)) return described
    described.area = corners.map(({ x, y }): Spot => [round(x / picture.width), round(y / picture.height)]) as [
      Spot,
      Spot,
      Spot,
      Spot,
    ]
    const changed = Object.entries(adjustment).filter(
      ([name, value]) => value !== noAdjustment[name as keyof typeof noAdjustment],
    )
    if (changed.length) described.fit = Object.fromEntries(changed)
    return described
  }

  const { width, height, depth } = sizeOf(object)
  const [toWidth, toHeight, toDepth] = [width, height, depth].map((n) => Number(n.toPrecision(4)))
  return {
    shape: object.shape,
    ...(object.shape === 'cutout' && {
      outline: outlineOn(object.outline.points, findPicture(object.sides.front.pictureId)),
    }),
    size: { width: toWidth, height: toHeight, depth: toDepth },
    rounding: object.rounding,
    sides: Object.fromEntries(sidesOf(object.shape).map((side) => [side, describe(side)])) as PopmeshConfig['sides'],
  }
}

function print(value: unknown): string {
  if (typeof value === 'string')
    return `'${JSON.stringify(value).slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")}'`
  if (Array.isArray(value)) return `[${value.map(print).join(', ')}]`
  if (value && typeof value === 'object') {
    return `{ ${Object.entries(value)
      .map(([name, inner]) => `${name}: ${print(inner)}`)
      .join(', ')} }`
  }
  return String(value)
}

function componentName(name: string) {
  const words =
    name
      .replace(/['’]/g, '')
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .match(/[A-Za-z0-9]+/g) ?? []
  const joined = words.map((word) => word[0].toUpperCase() + word.slice(1)).join('')
  if (!joined || joined === 'Popmesh') return 'MyModel'
  return /^\d/.test(joined) ? `Model${joined}` : joined
}

export function toSnippet(object: SceneObject, pictures: Picture[]) {
  const { shape, outline, size, rounding, sides } = toConfig(object, pictures)
  const props = [
    `shape="${shape}"`,
    outline && `outline="${outline}"`,
    `size={${print(size)}}`,
    `rounding={${rounding}}`,
    ['sides={{', ...Object.entries(sides).map(([side, config]) => `  ${side}: ${print(config)},`), '}}'].join(
      '\n      ',
    ),
  ].filter(Boolean)
  return `import { Popmesh } from 'popmesh/react'

export function ${componentName(object.name)}() {
  return (
    <Popmesh
      ${props.join('\n      ')}
    />
  )
}
`
}
