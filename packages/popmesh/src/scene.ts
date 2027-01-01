import { flattenOutline, type OutlinePoint } from './curve.js'
import { boundsOf, outlineProblem, quadProblem, type Point } from './outline.js'

export type Shape = 'cutout' | 'box'
export type SideName = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom' | 'edge'
export type FillKind = 'picture' | 'mirror' | 'copy' | 'stretch' | 'match' | 'colour'

/** Fits the marked area onto a side. Moves are shares of the side; rotation is in degrees. */
export type Adjustment = { x: number; y: number; scale: number; width: number; height: number; rotation: number }

export type Fill = {
  kind: FillKind
  colour: string
  pictureId: string
  /** Top left, top right, bottom right, bottom left, in picture pixels. */
  corners: Point[]
  adjustment: Adjustment
}

/** The parts of a picture the model needs to know. */
export type PictureInfo = { id: string; width: number; height: number }

export type Size = { width: number; height: number; depth: number }

export type SceneObject = {
  id: string
  name: string
  shape: Shape
  outline: { points: OutlinePoint[]; isClosed: boolean }
  /** Metres for the longest side of the marked front, before the front's own proportions are applied. */
  widthFactor: number
  heightFactor: number
  depth: number
  /** Percent of the object's longest side. */
  rounding: number
  sides: Record<SideName, Fill>
}

export const noAdjustment: Adjustment = { x: 0, y: 0, scale: 1, width: 1, height: 1, rotation: 0 }

export const sideLabels: Record<SideName, string> = {
  front: 'Front',
  back: 'Back',
  left: 'Left',
  right: 'Right',
  top: 'Top',
  bottom: 'Bottom',
  edge: 'Edge',
}

const opposites: Partial<Record<SideName, SideName>> = {
  back: 'front',
  left: 'right',
  right: 'left',
  top: 'bottom',
  bottom: 'top',
}

export function oppositeOf(side: SideName) {
  return opposites[side]
}

export function sidesOf(shape: Shape): SideName[] {
  return shape === 'cutout' ? ['front', 'back', 'edge'] : ['front', 'back', 'left', 'right', 'top', 'bottom']
}

export function isCopy(fill: Fill) {
  return fill.kind === 'copy' || fill.kind === 'mirror'
}

export function fillChoices(shape: Shape, side: SideName): FillKind[] {
  if (side === 'front') return shape === 'cutout' ? ['picture'] : ['picture', 'colour']
  if (side === 'edge') return ['stretch', 'match', 'colour', 'picture']
  // A cutout's back has the mirrored silhouette, so only a mirrored copy fits it.
  return shape === 'cutout'
    ? ['mirror', 'match', 'colour', 'picture']
    : ['copy', 'mirror', 'match', 'colour', 'picture']
}

export function defaultCorners({ width, height }: Omit<PictureInfo, 'id'>): Point[] {
  const [left, right, top, bottom] = [width * 0.2, width * 0.8, height * 0.2, height * 0.8]
  return [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ]
}

export function createObject(id: string, name: string, picture: PictureInfo): SceneObject {
  const fill = (kind: FillKind): Fill => ({
    kind,
    colour: '#808080',
    pictureId: picture.id,
    corners: defaultCorners(picture),
    adjustment: noAdjustment,
  })
  return {
    id,
    name,
    shape: 'cutout',
    outline: { points: [], isClosed: false },
    widthFactor: 1,
    heightFactor: 1,
    depth: 0.15,
    rounding: 2,
    sides: {
      front: fill('picture'),
      back: fill('mirror'),
      left: fill('match'),
      right: fill('match'),
      top: fill('match'),
      bottom: fill('match'),
      edge: fill('stretch'),
    },
  }
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function quadSize([topLeft, topRight, bottomRight, bottomLeft]: Point[]) {
  return {
    width: (distance(topLeft, topRight) + distance(bottomLeft, bottomRight)) / 2,
    height: (distance(topLeft, bottomLeft) + distance(topRight, bottomRight)) / 2,
  }
}

/** The front's proportions as marked on the picture, with the longest side at 1. */
export function frontProportions(object: SceneObject) {
  const { points } = object.outline
  if (object.shape === 'cutout' && points.length < 3) return { width: 1, height: 1 }
  const { width, height } =
    object.shape === 'cutout' ? boundsOf(flattenOutline(points)) : quadSize(object.sides.front.corners)
  const longest = Math.max(width, height)
  return longest > 0 ? { width: width / longest, height: height / longest } : { width: 1, height: 1 }
}

export function sizeOf(object: SceneObject): Size {
  const { width, height } = frontProportions(object)
  return { width: width * object.widthFactor, height: height * object.heightFactor, depth: object.depth }
}

export function usesOutline(object: SceneObject, side: SideName) {
  return object.shape === 'cutout' && side === 'front'
}

export function objectProblem(object: SceneObject): { side: SideName; message: string } | null {
  if (object.shape === 'cutout') {
    if (!object.outline.isClosed) return { side: 'front', message: 'Finish the outline to see the model.' }
    const message = outlineProblem(flattenOutline(object.outline.points))
    if (message) return { side: 'front', message }
  }
  for (const side of sidesOf(object.shape)) {
    const fill = object.sides[side]
    if (usesOutline(object, side) || fill.kind !== 'picture') continue
    const message = quadProblem(fill.corners)
    if (message) return { side, message: `${sideLabels[side]}: ${message}` }
  }
  return null
}

export function picturesUsedBy(object: SceneObject) {
  const used = sidesOf(object.shape)
    .map((side) => object.sides[side])
    .filter((fill) => fill.kind === 'picture')
  return [...new Set(used.map((fill) => fill.pictureId))]
}
