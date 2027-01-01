import { describe, expect, it } from 'vitest'
import {
  bendCurve,
  closedPath,
  flattenOutline,
  insertPoint,
  isCurve,
  moveHandle,
  nearestShare,
  removePoint,
  smoothPoint,
  toCurve,
  toLine,
  type OutlinePoint,
} from './curve.js'
import { outlineProblem, signedArea, type Point } from './outline.js'

const square = (): OutlinePoint[] => [
  { x: 100, y: 100 },
  { x: 300, y: 100 },
  { x: 300, y: 300 },
  { x: 100, y: 300 },
]
const smoothSquare = () => {
  const points = square()
  points.forEach((_, i) => smoothPoint(points, i, true))
  return points
}
const gapTo = (outline: Point[], p: Point) => Math.min(...outline.map((q) => Math.hypot(p.x - q.x, p.y - q.y)))

describe('flattenOutline', () => {
  it('leaves straight outlines as they are', () => {
    expect(flattenOutline(square())).toEqual(square())
  })

  it('follows a circle closely', () => {
    const reach = 100 * 0.5522847
    const circle: OutlinePoint[] = [
      { x: 100, y: 0, in: { x: 0, y: -reach }, out: { x: 0, y: reach } },
      { x: 0, y: 100, in: { x: reach, y: 0 }, out: { x: -reach, y: 0 } },
      { x: -100, y: 0, in: { x: 0, y: reach }, out: { x: 0, y: -reach } },
      { x: 0, y: -100, in: { x: -reach, y: 0 }, out: { x: reach, y: 0 } },
    ]
    const flat = flattenOutline(circle)
    flat.forEach((p) => expect(Math.abs(Math.hypot(p.x, p.y) - 100)).toBeLessThan(0.05))
    expect(Math.abs(signedArea(flat)) / (Math.PI * 100 ** 2)).toBeCloseTo(1, 1)
  })
})

describe('converting', () => {
  it('starts a curve on the straight line, with a handle at both ends', () => {
    const points = square()
    toCurve(points, 0)
    expect(isCurve(points, 0)).toBe(true)
    expect(isCurve(points, 1)).toBe(false)
    expect(points[0].out!.x).toBeCloseTo(200 / 3)
    expect(points[1].in!.x).toBeCloseTo(-200 / 3)
    flattenOutline(points)
      .slice(0, 2)
      .forEach((p) => expect(p.y).toBeCloseTo(100))
    toLine(points, 0)
    expect(points).toEqual(square())
  })

  it('converts the line that closes the outline', () => {
    const points = square()
    toCurve(points, 3)
    expect(points[3].out).toBeDefined()
    expect(points[0].in).toBeDefined()
    expect(closedPath(points)).toMatch(/^M100 100L300 100L300 300L100 300C.*100 100z$/)
  })

  it('smooths a square into a rounder shape that is still valid', () => {
    const flat = flattenOutline(smoothSquare())
    expect(outlineProblem(flat)).toBeNull()
    expect(signedArea(flat)).toBeGreaterThan(200 ** 2)
  })

  it('leaves the ends of an unfinished outline alone', () => {
    const points = square()
    points.forEach((_, i) => smoothPoint(points, i, false))
    expect(points[0].in).toBeUndefined()
    expect(points[3].out).toBeUndefined()
  })
})

describe('editing curves', () => {
  it('keeps handles in line on smooth points only', () => {
    const points = smoothSquare()
    moveHandle(points, 0, 'out', { x: 0, y: -50 })
    expect(points[0].in!.x).toBeCloseTo(0)
    expect(points[0].in!.y).toBeGreaterThan(0)
    delete points[0].isSmooth
    const kept = { ...points[0].in! }
    moveHandle(points, 0, 'out', { x: 40, y: 0 })
    expect(points[0].in).toEqual(kept)
  })

  it('adds a point to a curve without changing its shape', () => {
    const points = smoothSquare()
    const original = flattenOutline(smoothSquare())
    insertPoint(points, 1, { x: 340, y: 180 })
    expect(points).toHaveLength(5)
    flattenOutline(points).forEach((p) => expect(gapTo(original, p)).toBeLessThan(12))
    expect(signedArea(flattenOutline(points)) / signedArea(original)).toBeCloseTo(1, 2)
  })

  it('bends a curve so the grabbed spot follows the pointer', () => {
    const points = square()
    toCurve(points, 0)
    const share = nearestShare(points, 0, { x: 200, y: 100 })
    expect(share).toBeCloseTo(0.5)
    bendCurve(points, 0, share, { x: 200, y: 40 })
    expect(gapTo(flattenOutline(points), { x: 200, y: 40 })).toBeLessThan(8)
    expect([points[0].x, points[0].y, points[1].x, points[1].y]).toEqual([100, 100, 300, 100])
  })

  it('joins up curves and lines when a point is removed', () => {
    const curved = smoothSquare()
    removePoint(curved, 2, true)
    expect([0, 1, 2].every((line) => isCurve(curved, line))).toBe(true)
    const straight = square()
    removePoint(straight, 0, true)
    expect(straight).toEqual(square().slice(1))
    const unfinished = square()
    toCurve(unfinished, 2)
    removePoint(unfinished, 3, false)
    expect(unfinished).toEqual(square().slice(0, 3))
  })
})
