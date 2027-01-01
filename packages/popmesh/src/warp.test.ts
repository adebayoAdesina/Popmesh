import { describe, expect, it } from 'vitest'
import { noAdjustment } from './scene.js'
import { undoAdjustment, unitSquareTo, warpPixels } from './warp.js'

const skewed = [
  { x: 10, y: 20 },
  { x: 90, y: 5 },
  { x: 80, y: 95 },
  { x: 20, y: 70 },
]

function pixels(width: number, height: number, colourAt: (x: number, y: number) => number[]) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) data.set([...colourAt(x, y), 255], (y * width + x) * 4)
  }
  return { data, width, height }
}

describe('unitSquareTo', () => {
  it('sends each corner of the side to its marked corner', () => {
    const map = unitSquareTo(skewed)
    ;[map(0, 0), map(1, 0), map(1, 1), map(0, 1)].forEach((p, i) => {
      expect(p.x).toBeCloseTo(skewed[i].x)
      expect(p.y).toBeCloseTo(skewed[i].y)
    })
  })

  it('sends the middle to where the diagonals cross, as perspective does', () => {
    const middle = unitSquareTo(skewed)(0.5, 0.5)
    const [a, b, c, d] = skewed
    const onDiagonal = (p: typeof a, q: typeof a) => (q.x - p.x) * (middle.y - p.y) - (q.y - p.y) * (middle.x - p.x)
    expect(onDiagonal(a, c)).toBeCloseTo(0)
    expect(onDiagonal(b, d)).toBeCloseTo(0)
  })
})

describe('undoAdjustment', () => {
  it('leaves the side alone when nothing is adjusted', () => {
    expect(undoAdjustment(0.2, 0.7, noAdjustment, 3)).toEqual({ x: expect.closeTo(0.2), y: expect.closeTo(0.7) })
  })

  it('moves right and down, scales about the middle and turns clockwise', () => {
    expect(undoAdjustment(0.75, 0.6, { ...noAdjustment, x: 0.25, y: 0.1 }, 1)).toEqual({ x: 0.5, y: 0.5 })
    expect(undoAdjustment(1, 0.5, { ...noAdjustment, scale: 2 }, 1).x).toBeCloseTo(0.75)
    expect(undoAdjustment(1, 0.5, { ...noAdjustment, width: 0.5 }, 1).x).toBeCloseTo(1.5)
    const turned = undoAdjustment(1, 0.5, { ...noAdjustment, rotation: 90 }, 1)
    expect(turned.x).toBeCloseTo(0.5)
    expect(turned.y).toBeCloseTo(0)
  })
})

describe('warpPixels', () => {
  const quarters = pixels(100, 100, (x, y) => [x < 50 ? 0 : 200, y < 50 ? 0 : 200, 0])
  const corners = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
    { x: 0, y: 100 },
  ]
  const colourAt = (target: ReturnType<typeof pixels>, x: number, y: number) => [
    ...target.data.slice((y * target.width + x) * 4, (y * target.width + x) * 4 + 3),
  ]

  it('keeps the picture the right way round', () => {
    const target = pixels(20, 10, () => [9, 9, 9])
    warpPixels(quarters, target, corners, noAdjustment, 2, [1, 2, 3])
    expect(colourAt(target, 2, 2)).toEqual([0, 0, 0])
    expect(colourAt(target, 17, 2)).toEqual([200, 0, 0])
    expect(colourAt(target, 2, 8)).toEqual([0, 200, 0])
  })

  it('uses the background colour where the picture does not reach', () => {
    const target = pixels(20, 20, () => [9, 9, 9])
    warpPixels(quarters, target, corners, { ...noAdjustment, scale: 0.5 }, 1, [1, 2, 3])
    expect(colourAt(target, 0, 0)).toEqual([1, 2, 3])
    expect(colourAt(target, 7, 7)).toEqual([0, 0, 0])
  })
})
