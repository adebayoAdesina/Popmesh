export type Point = { x: number; y: number }

export function boundsOf(points: Point[]) {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  return { minX, minY, width: Math.max(...xs) - minX, height: Math.max(...ys) - minY }
}

export function signedArea(points: Point[]) {
  return (
    points.reduce((sum, p, i) => {
      const next = points[(i + 1) % points.length]
      return sum + p.x * next.y - next.x * p.y
    }, 0) / 2
  )
}

function side(a: Point, b: Point, p: Point) {
  return Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x))
}

export function crossesItself(points: Point[]) {
  const count = points.length
  for (let i = 0; i < count; i++) {
    const a = points[i]
    const b = points[(i + 1) % count]
    for (let j = i + 2; j < count; j++) {
      if (i === 0 && j === count - 1) continue
      const c = points[j]
      const d = points[(j + 1) % count]
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true
    }
  }
  return false
}

export function withoutRepeats(points: Point[]) {
  return points.filter((p, i) => {
    const previous = points[(i + points.length - 1) % points.length]
    return Math.hypot(p.x - previous.x, p.y - previous.y) > 1e-6
  })
}

export function outlineProblem(points: Point[]) {
  const distinct = withoutRepeats(points)
  if (distinct.length < 3) return 'Place at least three points around the object.'
  if (crossesItself(distinct)) return 'The outline crosses itself. Move a point or handle to untangle it.'
  const { width, height } = boundsOf(distinct)
  if (Math.min(width, height) < 4 || Math.abs(signedArea(distinct)) < 16) {
    return 'The outline is too small. Spread the points out.'
  }
  return null
}

// Mirrors the corner limit in three's ExtrudeGeometry, so this predicts the edge it will build.
function inset(points: Point[], distance: number) {
  const direction = Math.sign(signedArea(points))
  const inwardNormal = (a: Point, b: Point) => {
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    return { x: (-(b.y - a.y) / length) * direction, y: ((b.x - a.x) / length) * direction }
  }
  return points.map((p, i) => {
    const before = inwardNormal(points[(i + points.length - 1) % points.length], p)
    const after = inwardNormal(p, points[(i + 1) % points.length])
    const spread = Math.max(1 + before.x * after.x + before.y * after.y, 1e-6)
    const x = (before.x + after.x) / spread
    const y = (before.y + after.y) / spread
    const limit = Math.min(1, Math.SQRT2 / Math.hypot(x, y))
    return { x: p.x + x * limit * distance, y: p.y + y * limit * distance }
  })
}

export function safeRounding(points: Point[], wanted: number) {
  for (const share of [1, 0.75, 0.5, 0.25, 0.1]) {
    const shrunk = inset(points, wanted * share)
    const edgesKeepDirection = points.every((a, i) => {
      const next = (i + 1) % points.length
      const b = points[next]
      const dot = (b.x - a.x) * (shrunk[next].x - shrunk[i].x) + (b.y - a.y) * (shrunk[next].y - shrunk[i].y)
      return dot > 0
    })
    if (edgesKeepDirection && !crossesItself(shrunk)) return wanted * share
  }
  return 0
}

/** Corners run top left, top right, bottom right, bottom left. */
export function quadProblem(corners: Point[]) {
  const turnsRight = corners.every((corner, i) => {
    const next = corners[(i + 1) % 4]
    const afterNext = corners[(i + 2) % 4]
    return side(corner, next, afterNext) > 0
  })
  if (!turnsRight) return 'The corners cross or fold inwards. Keep 1 to 4 in order around the area.'
  if (signedArea(corners) < 16) return 'The marked area is too small. Spread the corners out.'
  return null
}
