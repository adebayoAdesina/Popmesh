import type { OutlinePoint } from './curve.js'
import {
  createObject,
  fillChoices,
  frontProportions,
  isCopy,
  noAdjustment,
  objectProblem,
  oppositeOf,
  sidesOf,
  type Adjustment,
  type Fill,
  type FillKind,
  type SceneObject,
  type Shape,
  type SideName,
  type Size,
} from './scene.js'

/** A place on a picture, from 0 to 1 across and down, so a resized copy of the picture still fits. */
export type Spot = [x: number, y: number]

export type SideConfig =
  | {
      type: 'picture'
      /** A path or link to the picture. */
      src: string
      /** Top left, top right, bottom right, bottom left. Leave out to use the whole picture. */
      area?: [Spot, Spot, Spot, Spot]
      /** Moves are shares of the side, scales are multipliers and rotation is in degrees. */
      fit?: Partial<Adjustment>
    }
  /** The opposite side, as it is. Boxes only. */
  | { type: 'copy' }
  /** The opposite side, flipped. */
  | { type: 'mirror' }
  /** The front's edge colours, stretched along the edge. Cutouts only. */
  | { type: 'stretch' }
  /** One colour, averaged from the front. */
  | { type: 'average' }
  /** Any CSS colour. */
  | { type: 'color'; color: string }

export type PopmeshConfig = {
  shape: Shape
  sides: Partial<Record<SideName, SideConfig>> & { front: SideConfig }
  /**
   * The cutout's outline on the front picture, as an SVG path of M, L, C and Z commands
   * with coordinates from 0 to 1. Leave out to use the whole picture.
   */
  outline?: string
  /** In metres. Missing measurements follow the front picture's proportions. */
  size?: Partial<Size>
  /** Rounded edges, as a percentage of the longest side. */
  rounding?: number
}

type PictureSize = { width: number; height: number }

const wholePicture: Spot[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]

const kinds: Record<SideConfig['type'], FillKind> = {
  picture: 'picture',
  copy: 'copy',
  mirror: 'mirror',
  stretch: 'stretch',
  average: 'match',
  color: 'colour',
}

/** Reads an outline and places it on a picture of the given size. */
export function parseOutline(path: string, { width, height }: PictureSize): OutlinePoint[] {
  const points: OutlinePoint[] = []
  const place = (x: number, y: number) => ({ x: x * width, y: y * height })
  const wrong = () =>
    new Error('The outline must be one SVG path made of M, L, C and Z commands, such as "M0 0L1 0L0.5 1Z".')
  const commands = path.match(/[a-zA-Z][^a-zA-Z]*/g) ?? []
  // "1e-7" is the only number form with a letter in it, and an outline never needs one that small.
  if (commands.join('').replace(/\s/g, '') !== path.replace(/\s/g, '')) throw wrong()

  commands.forEach((command, i) => {
    const letter = command[0]
    const numbers = (command.slice(1).match(/[^\s,]+/g) ?? [])
      .flatMap((part) => part.match(/-?[^-]+/g) ?? [])
      .map(Number)
    if (numbers.some((n) => !Number.isFinite(n)) || (letter === 'M') !== (i === 0)) throw wrong()
    if ((letter === 'M' || letter === 'L') && numbers.length === 2) {
      points.push(place(numbers[0], numbers[1]))
    } else if (letter === 'C' && numbers.length === 6) {
      const start = points.at(-1)!
      const [first, second, end] = [0, 2, 4].map((at) => place(numbers[at], numbers[at + 1]))
      start.out = { x: first.x - start.x, y: first.y - start.y }
      points.push({ ...end, in: { x: second.x - end.x, y: second.y - end.y } })
    } else if (!/^[zZ]$/.test(letter) || numbers.length || i !== commands.length - 1) {
      throw wrong()
    }
  })

  const first = points[0]
  const last = points.at(-1)
  // A path that returns to its start has said the same point twice.
  if (points.length > 1 && last && Math.hypot(last.x - first.x, last.y - first.y) < 1e-6 * Math.max(width, height)) {
    points.pop()
    if (last.in) first.in = last.in
  }
  return points
}

export function pictureSources({ shape, sides }: PopmeshConfig) {
  const used = sidesOf(shape).flatMap((side) => {
    const config = sides[side]
    return config?.type === 'picture' ? [config.src] : []
  })
  return [...new Set(used)]
}

function describeSides(shape: Shape, side: SideName) {
  const names = (Object.keys(kinds) as SideConfig['type'][]).filter((type) =>
    fillChoices(shape, side).includes(kinds[type]),
  )
  return names.map((name) => `"${name}"`).join(', ')
}

/** Turns a config into the object the 3D code works with. Pictures are identified by their `src`. */
export function toSceneObject(
  config: PopmeshConfig,
  sizeOfPicture: (src: string) => PictureSize,
  toHex: (color: string) => string,
): SceneObject {
  const { shape, sides, outline, size = {}, rounding } = config
  if (shape !== 'cutout' && shape !== 'box') throw new Error('shape must be "cutout" or "box".')
  const front = sides?.front
  if (!front) throw new Error('sides.front is required.')

  const frontPicture =
    front.type === 'picture' ? { id: front.src, ...sizeOfPicture(front.src) } : { id: '', width: 1000, height: 1000 }
  const object = createObject('popmesh', 'popmesh', frontPicture)
  object.shape = shape
  object.rounding = rounding ?? (shape === 'box' ? 0 : object.rounding)
  if (shape === 'box') object.sides.back.kind = isCopy({ kind: kinds[front.type] } as Fill) ? 'match' : 'copy'

  for (const [name, side] of Object.entries(sides) as [SideName, SideConfig | undefined][]) {
    if (!side) continue
    if (!sidesOf(shape).includes(name))
      throw new Error(`A ${shape} has no "${name}" side. Use ${sidesOf(shape).join(', ')}.`)
    const kind = kinds[side.type]
    if (!kind || !fillChoices(shape, name).includes(kind)) {
      throw new Error(`sides.${name} of a ${shape} cannot be "${side.type}". Use ${describeSides(shape, name)}.`)
    }
    const fill = object.sides[name]
    fill.kind = kind
    if (side.type === 'color') fill.colour = toHex(side.color)
    if (side.type === 'picture') {
      const { width, height } = sizeOfPicture(side.src)
      fill.pictureId = side.src
      fill.corners = (side.area ?? wholePicture).map(([x, y]) => ({ x: x * width, y: y * height }))
      fill.adjustment = { ...noAdjustment, ...side.fit }
    }
  }
  for (const name of sidesOf(shape)) {
    const opposite = oppositeOf(name)
    if (opposite && isCopy(object.sides[name]) && isCopy(object.sides[opposite])) {
      throw new Error(`sides.${name} and sides.${opposite} cannot copy each other.`)
    }
  }

  if (shape === 'cutout') {
    const points = outline
      ? parseOutline(outline, frontPicture)
      : wholePicture.map(([x, y]) => ({ x: x * frontPicture.width, y: y * frontPicture.height }))
    object.outline = { points, isClosed: true }
  }

  const proportions = frontProportions(object)
  const { width, height, depth = object.depth } = size
  if ([width, height, depth].some((n) => n !== undefined && !(n > 0))) throw new Error('Sizes must be more than 0.')
  object.widthFactor =
    width !== undefined ? width / proportions.width : height !== undefined ? height / proportions.height : 1
  object.heightFactor = height !== undefined ? height / proportions.height : object.widthFactor
  object.depth = depth

  const problem = objectProblem(object)
  if (problem) throw new Error(problem.message)
  return object
}
