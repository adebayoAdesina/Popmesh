import type { Point } from './outline.js'
import type { Adjustment } from './scene.js'

type Pixels = { data: Uint8ClampedArray; width: number; height: number }
type Rgb = [number, number, number]

/** Maps the unit square onto four corners, keeping straight lines straight. */
export function unitSquareTo([p0, p1, p2, p3]: Point[]) {
  const sumX = p0.x - p1.x + p2.x - p3.x
  const sumY = p0.y - p1.y + p2.y - p3.y
  const dx1 = p1.x - p2.x
  const dy1 = p1.y - p2.y
  const dx2 = p3.x - p2.x
  const dy2 = p3.y - p2.y
  const determinant = dx1 * dy2 - dx2 * dy1
  const g = (sumX * dy2 - dx2 * sumY) / determinant
  const h = (dx1 * sumY - sumX * dy1) / determinant
  const a = p1.x - p0.x + g * p1.x
  const b = p3.x - p0.x + h * p3.x
  const d = p1.y - p0.y + g * p1.y
  const e = p3.y - p0.y + h * p3.y
  return (u: number, v: number): Point => {
    const w = g * u + h * v + 1
    return { x: (a * u + b * v + p0.x) / w, y: (d * u + e * v + p0.y) / w }
  }
}

/** Finds which part of the marked area lands on a point of the side. Both use 0 to 1 coordinates. */
export function undoAdjustment(u: number, v: number, adjustment: Adjustment, aspect: number): Point {
  const angle = (adjustment.rotation * Math.PI) / 180
  const x = (u - 0.5 - adjustment.x) * aspect
  const y = v - 0.5 - adjustment.y
  const turnedX = x * Math.cos(angle) + y * Math.sin(angle)
  const turnedY = y * Math.cos(angle) - x * Math.sin(angle)
  return {
    x: turnedX / (aspect * adjustment.scale * adjustment.width) + 0.5,
    y: turnedY / (adjustment.scale * adjustment.height) + 0.5,
  }
}

/** Straightens the marked area onto a side. Parts the picture does not reach get the background colour. */
export function warpPixels(
  source: Pixels,
  target: Pixels,
  corners: Point[],
  adjustment: Adjustment,
  aspect: number,
  background: Rgb,
) {
  const toSource = unitSquareTo(corners)
  const maxX = source.width - 1
  const maxY = source.height - 1
  for (let row = 0; row < target.height; row++) {
    for (let column = 0; column < target.width; column++) {
      const out = (row * target.width + column) * 4
      target.data[out + 3] = 255
      const area = undoAdjustment((column + 0.5) / target.width, (row + 0.5) / target.height, adjustment, aspect)
      if (area.x < 0 || area.x > 1 || area.y < 0 || area.y > 1) {
        for (let channel = 0; channel < 3; channel++) target.data[out + channel] = background[channel]
        continue
      }
      const at = toSource(area.x, area.y)
      const x = Math.min(maxX, Math.max(0, at.x - 0.5))
      const y = Math.min(maxY, Math.max(0, at.y - 0.5))
      const left = Math.floor(x)
      const top = Math.floor(y)
      const shareX = x - left
      const shareY = y - top
      const topLeft = (top * source.width + left) * 4
      const right = left < maxX ? 4 : 0
      const down = top < maxY ? source.width * 4 : 0
      for (let channel = 0; channel < 3; channel++) {
        const i = topLeft + channel
        const upper = source.data[i] * (1 - shareX) + source.data[i + right] * shareX
        const lower = source.data[i + down] * (1 - shareX) + source.data[i + down + right] * shareX
        target.data[out + channel] = upper * (1 - shareY) + lower * shareY
      }
    }
  }
}
