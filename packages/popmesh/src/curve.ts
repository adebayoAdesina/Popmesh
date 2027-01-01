import { boundsOf, type Point } from './outline.js'

/**
 * A point on an outline. Handles are offsets from the point, so they travel with it.
 * The line to the next point is a curve when this point has `out` and the next has `in`.
 */
export type OutlinePoint = Point & { in?: Point; out?: Point; isSmooth?: boolean }
export type HandleSide = 'in' | 'out'
type Curve = [Point, Point, Point, Point]

const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y })
const subtract = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y })
const scale = (a: Point, by: number): Point => ({ x: a.x * by, y: a.y * by })
const mix = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
const length = (a: Point) => Math.hypot(a.x, a.y)

const after = (points: unknown[], index: number) => (index + 1) % points.length
const before = (points: unknown[], index: number) => (index + points.length - 1) % points.length

/** Lines are numbered by the point they start from. */
export function lineCount(points: OutlinePoint[], isClosed: boolean) {
  return isClosed ? points.length : Math.max(0, points.length - 1)
}

export function isCurve(points: OutlinePoint[], line: number) {
  return Boolean(points[line]?.out && points[after(points, line)]?.in)
}

function curveOf(points: OutlinePoint[], line: number): Curve {
  const start = points[line]
  const end = points[after(points, line)]
  const { x: startX, y: startY } = start
  const { x: endX, y: endY } = end
  return [
    { x: startX, y: startY },
    add(start, start.out ?? { x: 0, y: 0 }),
    add(end, end.in ?? { x: 0, y: 0 }),
    { x: endX, y: endY },
  ]
}

function pointAt([p0, p1, p2, p3]: Curve, t: number): Point {
  const s = 1 - t
  const weights = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]
  return {
    x: p0.x * weights[0] + p1.x * weights[1] + p2.x * weights[2] + p3.x * weights[3],
    y: p0.y * weights[0] + p1.y * weights[1] + p2.y * weights[2] + p3.y * weights[3],
  }
}

const flattened = new WeakMap<OutlinePoint[], Point[]>()

/** Turns curves into short straight lines, close enough that the difference cannot be seen. */
export function flattenOutline(points: OutlinePoint[]): Point[] {
  const known = flattened.get(points)
  if (known) return known
  const { width, height } = points.length ? boundsOf(points) : { width: 0, height: 0 }
  const tolerance = Math.max(width, height, 1) * 0.001
  const flat = points.flatMap(({ x, y }, line) => {
    if (!isCurve(points, line)) return [{ x, y }]
    const curve = curveOf(points, line)
    const [p0, p1, p2, p3] = curve
    const bend = Math.max(length(add(subtract(p0, scale(p1, 2)), p2)), length(add(subtract(p1, scale(p2, 2)), p3)))
    const steps = Math.min(64, Math.max(1, Math.ceil(Math.sqrt((0.75 * bend) / tolerance))))
    return Array.from({ length: steps }, (_, step) => pointAt(curve, step / steps))
  })
  flattened.set(points, flat)
  return flat
}

export function linePath(points: OutlinePoint[], line: number) {
  const [p0, p1, p2, p3] = curveOf(points, line)
  const end = `${p3.x} ${p3.y}`
  return `M${p0.x} ${p0.y}${isCurve(points, line) ? `C${p1.x} ${p1.y} ${p2.x} ${p2.y} ${end}` : `L${end}`}`
}

export function closedPath(points: OutlinePoint[]) {
  if (points.length === 0) return ''
  const lines = points.map((_, line) => linePath(points, line).replace(/^M[^CL]*/, ''))
  return `M${points[0].x} ${points[0].y}${lines.join('')}z`
}

/** How far along a line, from 0 to 1, its closest spot to a point is. */
export function nearestShare(points: OutlinePoint[], line: number, target: Point) {
  const curve = curveOf(points, line)
  let nearest = 0
  let shortest = Infinity
  for (let step = 0; step <= 200; step++) {
    const gap = length(subtract(pointAt(curve, step / 200), target))
    if (gap < shortest) [nearest, shortest] = [step / 200, gap]
  }
  return nearest
}

// The functions below change the points they are given. The store hands them drafts.

export function moveHandle(points: OutlinePoint[], index: number, side: HandleSide, offset: Point) {
  const point = points[index]
  if (!point?.[side]) return
  point[side] = offset
  const otherSide = side === 'in' ? 'out' : 'in'
  const other = point[otherSide]
  const reach = length(offset)
  if (point.isSmooth && other && reach > 1e-6) point[otherSide] = scale(offset, -length(other) / reach)
}

export function toCurve(points: OutlinePoint[], line: number) {
  if (isCurve(points, line)) return
  const start = points[line]
  const end = points[after(points, line)]
  const third = scale(subtract(end, start), 1 / 3)
  start.out = third
  end.in = scale(third, -1)
}

export function toLine(points: OutlinePoint[], line: number) {
  const start = points[line]
  const end = points[after(points, line)]
  delete start.out
  delete end.in
  delete start.isSmooth
  delete end.isSmooth
}

/** Curves the lines on both sides of a point so the outline flows through it. */
export function smoothPoint(points: OutlinePoint[], index: number, isClosed: boolean) {
  const point = points[index]
  const previous = before(points, index)
  const next = after(points, index)
  if (!isClosed && (index === 0 || index === points.length - 1)) return
  toCurve(points, previous)
  toCurve(points, index)
  const direction = subtract(points[next], points[previous])
  const reach = length(direction)
  if (reach > 1e-6) {
    point.in = scale(direction, -length(subtract(point, points[previous])) / 3 / reach)
    point.out = scale(direction, length(subtract(points[next], point)) / 3 / reach)
  }
  point.isSmooth = true
}

/** Splits a line without changing its shape. A straight line takes the new point wherever it is put. */
export function insertPoint(points: OutlinePoint[], line: number, target: Point) {
  if (!isCurve(points, line)) {
    points.splice(line + 1, 0, { x: target.x, y: target.y })
    return
  }
  const share = Math.min(0.98, Math.max(0.02, nearestShare(points, line, target)))
  const [p0, p1, p2, p3] = curveOf(points, line)
  const [a, b, c] = [mix(p0, p1, share), mix(p1, p2, share), mix(p2, p3, share)]
  const [d, e] = [mix(a, b, share), mix(b, c, share)]
  const middle = mix(d, e, share)
  points[line].out = subtract(a, p0)
  points[after(points, line)].in = subtract(c, p3)
  points.splice(line + 1, 0, { ...middle, in: subtract(d, middle), out: subtract(e, middle), isSmooth: true })
}

export function removePoint(points: OutlinePoint[], index: number, isClosed: boolean) {
  const previous = before(points, index)
  const isEnd = !isClosed && (index === 0 || index === points.length - 1)
  const joinsCurve = !isEnd && (isCurve(points, previous) || isCurve(points, index))
  const start = points[previous]
  const end = points[after(points, index)]
  points.splice(index, 1)
  if (joinsCurve) {
    const third = scale(subtract(end, start), 1 / 3)
    start.out ??= third
    end.in ??= scale(third, -1)
  } else {
    delete start.out
    delete end.in
  }
}

/** Pulls a curve by one of its spots, moving the handles so that spot follows the pointer. */
export function bendCurve(points: OutlinePoint[], line: number, share: number, target: Point) {
  if (!isCurve(points, line)) return
  const t = Math.min(0.9, Math.max(0.1, share))
  const move = subtract(target, pointAt(curveOf(points, line), t))
  const end = after(points, line)
  // The nearer end does more of the bending.
  const endShare = t * t * (3 - 2 * t)
  const startOut = add(points[line].out!, scale(move, (1 - endShare) / (3 * t * (1 - t) ** 2)))
  const endIn = add(points[end].in!, scale(move, endShare / (3 * t * t * (1 - t))))
  moveHandle(points, line, 'out', startOut)
  moveHandle(points, end, 'in', endIn)
}
