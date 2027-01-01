import { flattenOutline } from './curve.js'
import { boundsOf, type Point } from './outline.js'
import {
  isCopy,
  oppositeOf,
  quadSize,
  sidesOf,
  sizeOf,
  usesOutline,
  type Fill,
  type SceneObject,
  type SideName,
} from './scene.js'
import { CELL_BORDER, flipped, insideBorder, layoutSheet, regionOf, type Cell, type Region } from './sheet.js'
import { distanceAround } from './solid.js'
import { warpPixels } from './warp.js'

export type Images = ReadonlyMap<string, HTMLImageElement>
type Rgb = [number, number, number]

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('This browser could not create the texture.')
  return { canvas, context }
}

function averageColour(source: HTMLCanvasElement): Rgb {
  const { context } = createCanvas(32, 32)
  context.imageSmoothingQuality = 'high'
  context.drawImage(source, 0, 0, 32, 32)
  const { data } = context.getImageData(0, 0, 32, 32)
  const total = [0, 0, 0]
  let coverage = 0
  for (let i = 0; i < data.length; i += 4) {
    for (let channel = 0; channel < 3; channel++) total[channel] += data[i + channel] * data[i + 3]
    coverage += data[i + 3]
  }
  return total.map((sum) => Math.round(sum / Math.max(coverage, 1))) as Rgb
}

const cssColour = (rgb: Rgb) => `rgb(${rgb.join(' ')})`

type Painted = { canvas: HTMLCanvasElement; average: Rgb }

function paintCutout(image: HTMLImageElement, points: Point[], width: number, height: number): Painted {
  const bounds = boundsOf(points)
  const usable = 1 - CELL_BORDER * 2
  const cutout = createCanvas(width, height)
  cutout.context.translate(width * CELL_BORDER, height * CELL_BORDER)
  cutout.context.scale((width * usable) / bounds.width, (height * usable) / bounds.height)
  cutout.context.translate(-bounds.minX, -bounds.minY)
  cutout.context.beginPath()
  points.forEach((p) => cutout.context.lineTo(p.x, p.y))
  cutout.context.fill()
  cutout.context.globalCompositeOperation = 'source-in'
  cutout.context.imageSmoothingQuality = 'high'
  cutout.context.drawImage(image, 0, 0)

  // Spread the object's edge colours outwards so the background never shows on the sides or corners.
  const { canvas, context } = createCanvas(width, height)
  context.drawImage(cutout.canvas, 0, 0)
  context.globalCompositeOperation = 'destination-over'
  for (const share of [1 / 3, 2 / 3, 1]) {
    for (let turn = 0; turn < 8; turn++) {
      const angle = (turn * Math.PI) / 4
      context.drawImage(
        cutout.canvas,
        Math.cos(angle) * share * width * CELL_BORDER,
        Math.sin(angle) * share * height * CELL_BORDER,
      )
    }
  }
  const average = averageColour(cutout.canvas)
  context.fillStyle = cssColour(average)
  context.fillRect(0, 0, width, height)
  return { canvas, average }
}

function paintArea(image: HTMLImageElement, fill: Fill, aspect: number, width: number, height: number): Painted {
  const bounds = boundsOf(fill.corners)
  const wanted = quadSize(fill.corners)
  const inner = insideBorder({ x: 0, y: 0, width, height })
  // Shrinking first avoids the speckle that comes from skipping over pixels of a large photo.
  const shrink = Math.min(1, Math.max(inner.width / wanted.width, inner.height / wanted.height))
  const source = createCanvas(bounds.width * shrink, bounds.height * shrink)
  source.context.imageSmoothingQuality = 'high'
  source.context.drawImage(
    image,
    bounds.minX,
    bounds.minY,
    bounds.width,
    bounds.height,
    0,
    0,
    source.canvas.width,
    source.canvas.height,
  )
  const corners = fill.corners.map((p) => ({
    x: ((p.x - bounds.minX) / bounds.width) * source.canvas.width,
    y: ((p.y - bounds.minY) / bounds.height) * source.canvas.height,
  }))
  const average = averageColour(source.canvas)
  const side = createCanvas(inner.width, inner.height)
  const target = side.context.createImageData(side.canvas.width, side.canvas.height)
  warpPixels(
    source.context.getImageData(0, 0, source.canvas.width, source.canvas.height),
    target,
    corners,
    fill.adjustment,
    aspect,
    average,
  )
  side.context.putImageData(target, 0, 0)

  const { canvas, context } = createCanvas(width, height)
  context.drawImage(side.canvas, 0, 0, width, height)
  context.drawImage(side.canvas, inner.x, inner.y, inner.width, inner.height)
  return { canvas, average }
}

// Edits replace only what changed in the store, so an unchanged fill or outline can reuse its last painting.
const recentPaintings = new WeakMap<object, { key: string; painted: Painted }>()

function reusePainting(subject: object, key: string, paint: () => Painted) {
  const recent = recentPaintings.get(subject)
  if (recent?.key === key) return recent.painted
  const painted = paint()
  recentPaintings.set(subject, { key, painted })
  return painted
}

function parseColour(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
}

function aspectOf(object: SceneObject, side: SideName) {
  const { width, height, depth } = sizeOf(object)
  if (side === 'left' || side === 'right') return depth / height
  if (side === 'top' || side === 'bottom') return width / depth
  if (side === 'edge') {
    return (
      distanceAround({
        shape: object.shape,
        outline: flattenOutline(object.outline.points),
        size: { width, height, depth },
      }) / depth
    )
  }
  return width / height
}

/** Paints every side onto one sheet and reports where each side ended up. */
export function paintSheet(object: SceneObject, images: Images, maxSize: number) {
  const sides = sidesOf(object.shape)
  const pictured = sides.filter((side) => object.sides[side].kind === 'picture')
  const points = flattenOutline(object.outline.points)

  function resolveColour(side: SideName, frontAverage: Rgb) {
    const { kind, colour } = object.sides[side]
    return kind === 'colour' ? parseColour(colour) : frontAverage
  }

  // A copy points at its opposite side, unless that side is itself a copy.
  function sourceOf(side: SideName) {
    const opposite = oppositeOf(side)
    if (!opposite || !isCopy(object.sides[side]) || isCopy(object.sides[opposite])) return side
    return opposite
  }

  const plainSides = sides.filter((side) => {
    const { kind } = object.sides[side]
    return kind === 'colour' || kind === 'match' || (isCopy(object.sides[side]) && sourceOf(side) === side)
  })

  const sheet = layoutSheet(
    pictured.map((side) => {
      const area = usesOutline(object, side) ? boundsOf(points) : quadSize(object.sides[side].corners)
      return { width: area.width / (1 - CELL_BORDER * 2), height: area.height / (1 - CELL_BORDER * 2) }
    }),
    plainSides.length,
    maxSize,
  )
  const { canvas, context } = createCanvas(sheet.width, sheet.height)
  const regions: Partial<Record<SideName, Region>> = {}
  let frontAverage = parseColour(object.sides.front.colour)

  pictured.forEach((side, i) => {
    const cell: Cell = sheet.cells[i]
    const fill = object.sides[side]
    const image = images.get(fill.pictureId)
    if (!image) throw new Error('A picture used by this object has not loaded.')
    const size = `${cell.width}x${cell.height}`
    const painted = usesOutline(object, side)
      ? reusePainting(points, `${size} ${fill.pictureId}`, () => paintCutout(image, points, cell.width, cell.height))
      : reusePainting(fill, `${size} ${aspectOf(object, side)}`, () =>
          paintArea(image, fill, aspectOf(object, side), cell.width, cell.height),
        )
    context.drawImage(painted.canvas, cell.x, cell.y)
    regions[side] = regionOf(cell, sheet)
    if (side === 'front') frontAverage = painted.average
  })

  plainSides.forEach((side, i) => {
    const { x, y, width, height } = sheet.swatches[i]
    context.fillStyle = cssColour(resolveColour(side, frontAverage))
    context.fillRect(x, y, width, height)
    const u = (x + width / 2) / sheet.width
    const v = (y + height / 2) / sheet.height
    regions[side] = { u0: u, v0: v, u1: u, v1: v }
  })

  for (const side of sides) {
    const source = sourceOf(side)
    if (source === side) continue
    const region = regions[source]!
    regions[side] = object.sides[side].kind === 'mirror' ? flipped(region) : region
  }
  return { canvas, regions }
}
