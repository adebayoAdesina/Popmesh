import type { BufferGeometry } from 'three'
import { describe, expect, it } from 'vitest'
import { flattenOutline, smoothPoint, type OutlinePoint } from './curve.js'
import { outlineProblem, quadProblem, safeRounding, type Point } from './outline.js'
import type { SideName } from './scene.js'
import { layoutSheet, regionOf, type Region } from './sheet.js'
import { buildSolid } from './solid.js'

const square: Point[] = [
  { x: 100, y: 100 },
  { x: 300, y: 100 },
  { x: 300, y: 300 },
  { x: 100, y: 300 },
]

const star: Point[] = Array.from({ length: 10 }, (_, i) => {
  const radius = i % 2 ? 80 : 200
  const angle = (i * Math.PI) / 5 - Math.PI / 2
  return { x: 400 + radius * Math.cos(angle), y: 300 + radius * Math.sin(angle) }
})

const curvedStar: OutlinePoint[] = star.map((p) => ({ ...p }))
curvedStar.forEach((_, i) => smoothPoint(curvedStar, i, true))

const whole: Region = { u0: 0, v0: 0, u1: 1, v1: 1 }
const cutoutRegions = { front: whole, back: whole }
const boxRegions = { front: whole, back: whole, left: whole, right: whole, top: whole, bottom: whole }

function openEdges(geometry: BufferGeometry, longest: number) {
  const position = geometry.getAttribute('position')
  const index = geometry.getIndex()!
  const key = (i: number) =>
    [position.getX(i), position.getY(i), position.getZ(i)].map((n) => Math.round((n / longest) * 1e4) || 0).join()
  const edges = new Map<string, number>()
  for (let i = 0; i < index.count; i += 3) {
    const corners = [0, 1, 2].map((c) => key(index.getX(i + c)))
    corners.forEach((from, c) => {
      const edge = `${from}|${corners[(c + 1) % 3]}`
      edges.set(edge, (edges.get(edge) ?? 0) + 1)
    })
  }
  return [...edges].filter(([edge, uses]) => edges.get(edge.split('|').reverse().join('|')) !== uses).length
}

function volume(geometry: BufferGeometry) {
  const p = geometry.getAttribute('position')
  const index = geometry.getIndex()!
  let total = 0
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((n) => index.getX(i + n))
    total +=
      p.getX(a) * (p.getY(b) * p.getZ(c) - p.getZ(b) * p.getY(c)) -
      p.getY(a) * (p.getX(b) * p.getZ(c) - p.getZ(b) * p.getX(c)) +
      p.getZ(a) * (p.getX(b) * p.getY(c) - p.getY(b) * p.getX(c))
  }
  return total / 6
}

describe('outline checks', () => {
  it('accepts a simple outline in either direction', () => {
    expect(outlineProblem(square)).toBeNull()
    expect(outlineProblem([...square].reverse())).toBeNull()
  })

  it('explains outlines that cannot become a solid', () => {
    expect(outlineProblem(square.slice(0, 2))).toMatch(/three points/)
    expect(outlineProblem([square[0], square[2], square[1], square[3]])).toMatch(/crosses itself/)
    expect(outlineProblem([square[0], square[0], square[1]])).toMatch(/three points/)
    expect(outlineProblem(square.map((p) => ({ x: p.x / 100, y: p.y / 100 })))).toMatch(/too small/)
  })

  it('accepts turned corners but not crossed, folded or reversed ones', () => {
    expect(quadProblem(square)).toBeNull()
    expect(quadProblem([square[3], square[0], square[1], square[2]])).toBeNull()
    expect(quadProblem([square[0], square[2], square[1], square[3]])).toMatch(/cross/)
    expect(quadProblem([square[0], square[1], { x: 150, y: 150 }, square[3]])).toMatch(/fold/)
    expect(quadProblem([...square].reverse())).toMatch(/order/)
  })
})

describe('buildSolid', () => {
  it.each([
    ['coin-sized cutout', 'cutout', square, { width: 0.02, height: 0.02, depth: 0.002 }, 3],
    ['cutout', 'cutout', star, { width: 1, height: 0.9, depth: 0.15 }, 0],
    ['rounded cutout drawn backwards', 'cutout', [...star].reverse(), { width: 1, height: 0.9, depth: 0.15 }, 4],
    ['stretched cutout', 'cutout', star, { width: 3, height: 0.5, depth: 0.4 }, 5],
    ['curved cutout', 'cutout', flattenOutline(curvedStar), { width: 1, height: 0.9, depth: 0.2 }, 3],
    ['box', 'box', [], { width: 2, height: 1, depth: 3 }, 0],
    ['rounded box', 'box', [], { width: 20, height: 40, depth: 10 }, 5],
  ] as const)('makes a closed solid of the requested size: %s', (_, shape, outline, size, rounding) => {
    const regions = shape === 'box' ? boxRegions : cutoutRegions
    const { geometry } = buildSolid({ shape, outline: [...outline], size, rounding, regions })
    const longest = Math.max(size.width, size.height, size.depth)
    expect(openEdges(geometry, longest)).toBe(0)
    expect(volume(geometry)).toBeGreaterThan(0)
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox!
    const expected = [-size.width / 2, 0, -size.depth / 2, size.width / 2, size.height, size.depth / 2]
    ;[...min.toArray(), ...max.toArray()].forEach((n, i) => expect(n / longest).toBeCloseTo(expected[i] / longest, 5))
  })

  it('fills a box exactly', () => {
    const size = { width: 2, height: 1, depth: 3 }
    expect(
      volume(buildSolid({ shape: 'box', outline: [], size, rounding: 0, regions: boxRegions }).geometry),
    ).toBeCloseTo(6, 4)
  })

  it('puts the top left of each box side where a viewer facing it expects', () => {
    const regions = Object.fromEntries(
      Object.keys(boxRegions).map((side, i) => [side, { u0: i * 10, v0: 0, u1: i * 10 + 1, v1: 1 }]),
    ) as Record<SideName, Region>
    const { geometry } = buildSolid({
      shape: 'box',
      outline: [],
      size: { width: 2, height: 2, depth: 2 },
      rounding: 0,
      regions,
    })
    const position = geometry.getAttribute('position')
    const uv = geometry.getAttribute('uv')
    const topLeftCorners = Object.keys(boxRegions).map((_, side) => {
      for (let i = 0; i < uv.count; i++) {
        if (Math.abs(uv.getX(i) - side * 10) < 1e-5 && Math.abs(uv.getY(i)) < 1e-5) {
          return [position.getX(i), position.getY(i), position.getZ(i)].map(Math.round)
        }
      }
    })
    expect(topLeftCorners).toEqual([
      [-1, 2, 1],
      [1, 2, -1],
      [-1, 2, -1],
      [1, 2, 1],
      [-1, 2, -1],
      [-1, 0, 1],
    ])
  })

  it('wraps an edge picture once around a cutout', () => {
    const { geometry } = buildSolid({
      shape: 'cutout',
      outline: square,
      size: { width: 1, height: 1, depth: 0.2 },
      rounding: 0,
      regions: { ...cutoutRegions, edge: { u0: 10, v0: 0, u1: 14, v1: 1 } },
    })
    const uv = geometry.getAttribute('uv')
    const along = new Set<number>()
    for (let i = 0; i < uv.count; i++) if (uv.getX(i) > 5) along.add(Math.round(uv.getX(i) * 1000) / 1000)
    expect([...along].sort((a, b) => a - b)).toEqual([10, 11, 12, 13, 14])
  })
})

describe('safeRounding', () => {
  it('keeps rounding that fits and shrinks rounding that would fold the edge', () => {
    const unitSquare = square.map((p) => ({ x: p.x / 200, y: p.y / 200 }))
    expect(safeRounding(unitSquare, 0.05)).toBe(0.05)
    const sliver = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 0.06 },
      { x: 0, y: 0.06 },
    ]
    expect(safeRounding(sliver, 0.05)).toBeLessThan(0.03)
  })
})

describe('layoutSheet', () => {
  it.each([0, 1, 2, 3, 4, 5, 6])('fits %i pictures and some colours without overlap', (count) => {
    const sheet = layoutSheet(
      Array.from({ length: count }, () => ({ width: 700, height: 300 })),
      3,
      2048,
    )
    const areas = [...sheet.cells, ...sheet.swatches]
    areas.forEach((a, i) => {
      expect(a.x + a.width).toBeLessThanOrEqual(sheet.width)
      expect(a.y + a.height).toBeLessThanOrEqual(sheet.height)
      areas.slice(i + 1).forEach((b) => {
        const isApart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y
        expect(isApart).toBe(true)
      })
    })
    expect([sheet.width, sheet.height].every((n) => Number.isInteger(Math.log2(n)) && n <= 2048)).toBe(true)
    sheet.cells.forEach((cell) => expect(regionOf(cell, sheet).u1).toBeLessThan((cell.x + cell.width) / sheet.width))
  })
})
