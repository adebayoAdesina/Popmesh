import { parseOutline, toSceneObject, type PopmeshConfig } from '@core/config'
import { flattenOutline, smoothPoint } from '@core/curve'
import { createObject, sizeOf } from '@core/scene'
import { describe, expect, it } from 'vitest'
import type { Picture } from './picture'
import { sourceOf, toConfig, toSnippet } from './snippet'

const photo: Picture = {
  id: 'p1',
  url: 'blob:1',
  name: "Ade's star",
  fileName: "Ade's star.png",
  width: 800,
  height: 400,
}
const online: Picture = {
  id: 'p2',
  url: 'blob:2',
  name: 'back',
  fileName: 'back.jpg',
  link: 'https://pics.example/back.jpg',
  width: 300,
  height: 600,
}
const pictures = [photo, online]
const sizes = { [`/${photo.fileName}`]: photo, [online.link!]: online }
const read = (config: PopmeshConfig) =>
  toSceneObject(
    config,
    (src) => sizes[src],
    (color) => color,
  )

function cutout() {
  const object = createObject('o1', "Ade's 1st star", photo)
  object.outline = {
    points: [
      { x: 100, y: 50 },
      { x: 500, y: 60 },
      { x: 480, y: 350 },
      { x: 120, y: 330 },
    ],
    isClosed: true,
  }
  return object
}

describe('toConfig and back', () => {
  it('rebuilds a curved cutout with a linked back', () => {
    const object = cutout()
    object.outline.points.forEach((_, i) => i !== 2 && smoothPoint(object.outline.points, i, true))
    object.widthFactor = 2
    object.sides.back = {
      ...object.sides.back,
      kind: 'picture',
      pictureId: online.id,
      corners: [
        { x: 30, y: 60 },
        { x: 270, y: 60 },
        { x: 270, y: 540 },
        { x: 30, y: 540 },
      ],
      adjustment: { ...object.sides.back.adjustment, scale: 1.5, rotation: 90 },
    }
    const rebuilt = read(toConfig(object, pictures))
    const [before, after] = [object, rebuilt].map((o) => flattenOutline(o.outline.points))
    expect(after).toHaveLength(before.length)
    after.forEach((p, i) => expect(Math.hypot(p.x - before[i].x, p.y - before[i].y)).toBeLessThan(0.2))
    Object.entries(sizeOf(object)).forEach(([side, n]) => expect(sizeOf(rebuilt)[side as 'width']).toBeCloseTo(n, 3))
    expect(rebuilt.sides.back).toMatchObject({
      kind: 'picture',
      pictureId: online.link,
      corners: object.sides.back.corners,
      adjustment: { scale: 1.5, rotation: 90, x: 0 },
    })
    expect(rebuilt.sides.edge.kind).toBe('stretch')
  })

  it('rebuilds every side of a box', () => {
    const object = cutout()
    object.shape = 'box'
    object.sides.back.kind = 'copy'
    object.sides.left = { ...object.sides.left, kind: 'colour', colour: '#12ab34' }
    object.sides.right.kind = 'mirror'
    const config = toConfig(object, pictures)
    expect(config.outline).toBeUndefined()
    const rebuilt = read(config)
    for (const side of ['front', 'back', 'left', 'right', 'top', 'bottom'] as const) {
      expect(rebuilt.sides[side].kind).toBe(object.sides[side].kind)
    }
    expect(rebuilt.sides.left.colour).toBe('#12ab34')
  })
})

describe('toSnippet', () => {
  it('makes a valid name and escapes file names', () => {
    const snippet = toSnippet(cutout(), pictures)
    expect(snippet).toContain('export function Ades1stStar()')
    expect(snippet).toContain(`front: { type: 'picture', src: '/Ade\\'s star.png' },`)
    expect(snippet).toMatch(/outline="M0\.125 0\.125L[^"]*Z"/)
  })

  it('keeps odd file names working as addresses', () => {
    expect(sourceOf({ ...photo, fileName: '50% off #1.png' })).toBe('/50%25 off %231.png')
  })

  it.each([
    ['3 boxes', 'Model3Boxes'],
    ['日本', 'MyModel'],
    ['popmesh', 'MyModel'],
    ['Étoile', 'Etoile'],
  ])('names %s %s', (name, expected) => {
    expect(toSnippet({ ...cutout(), name }, pictures)).toContain(`function ${expected}()`)
  })
})

describe('writing a config by hand', () => {
  const src = online.link!
  it('fills in everything but the front', () => {
    const box = read({ shape: 'box', sides: { front: { type: 'picture', src } }, size: { height: 3 } })
    expect(sizeOf(box)).toEqual({ width: 1.5, height: 3, depth: 0.15 })
    expect(box.sides.back.kind).toBe('copy')
    expect(read({ shape: 'cutout', sides: { front: { type: 'picture', src } } }).outline.points).toHaveLength(4)
  })

  it.each<[string, PopmeshConfig, RegExp]>([
    [
      'a side the shape lacks',
      { shape: 'cutout', sides: { front: { type: 'picture', src }, left: { type: 'average' } } },
      /no "left" side/,
    ],
    [
      'a type the side cannot use',
      { shape: 'cutout', sides: { front: { type: 'picture', src }, back: { type: 'copy' } } },
      /cannot be "copy"/,
    ],
    [
      'sides copying each other',
      { shape: 'box', sides: { front: { type: 'picture', src }, left: { type: 'copy' }, right: { type: 'mirror' } } },
      /copy each other/,
    ],
    [
      'a bad outline',
      { shape: 'cutout', outline: 'M0 0 Q1 1 0 1Z', sides: { front: { type: 'picture', src } } },
      /M, L, C and Z/,
    ],
    [
      'a crossed outline',
      { shape: 'cutout', outline: 'M0 0L1 1L1 0L0 1Z', sides: { front: { type: 'picture', src } } },
      /crosses itself/,
    ],
    ['a zero size', { shape: 'box', size: { width: 0 }, sides: { front: { type: 'picture', src } } }, /more than 0/],
  ])('explains %s', (_, config, message) => {
    expect(() => read(config)).toThrow(message)
  })

  it('reads commas, spaces and a repeated last point', () => {
    const points = parseOutline('M 0,0 L1-0 L 1 1 C .8,1 .2,1 0 0 Z', { width: 100, height: 50 })
    expect(points.map(({ x, y }) => [x, y || 0])).toEqual([
      [0, 0],
      [100, 0],
      [100, 50],
    ])
    expect(points[0].in).toEqual({ x: 20, y: 50 })
  })
})
