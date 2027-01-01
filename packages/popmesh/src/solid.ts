import { BufferAttribute, ExtrudeGeometry, Shape as OutlineShape, Vector2 } from 'three'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { boundsOf, safeRounding, signedArea, withoutRepeats, type Point } from './outline.js'
import type { Shape, SideName, Size } from './scene.js'
import { CELL_BORDER, type Region } from './sheet.js'

const SMOOTH_BELOW = (40 * Math.PI) / 180
// Outlines tend to sit slightly outside the object, so stretched edges take their colour from just inside.
const EDGE_COLOUR_INSET = 0.012

type SolidOptions = {
  shape: Shape
  /** In picture pixels. Ignored for boxes. */
  outline: Point[]
  size: Size
  rounding: number
  /** Leave out `edge` to stretch the front's edge colours along the sides. */
  regions: Partial<Record<SideName, Region>>
}

function placeOutline({ shape, outline, size }: Pick<SolidOptions, 'shape' | 'outline' | 'size'>) {
  if (shape === 'box') {
    const x = size.width / 2
    return [
      { x: -x, y: 0 },
      { x, y: 0 },
      { x, y: size.height },
      { x: -x, y: size.height },
    ]
  }
  const points = withoutRepeats(outline)
  const { minX, minY, width, height } = boundsOf(points)
  const placed = points.map((p) => ({
    x: ((p.x - minX) / width - 0.5) * size.width,
    y: (1 - (p.y - minY) / height) * size.height,
  }))
  return signedArea(placed) < 0 ? placed.reverse() : placed
}

function distancesAround(points: Point[]) {
  const distances = [0]
  points.forEach((p, i) => {
    const next = points[(i + 1) % points.length]
    distances.push(distances[i] + Math.hypot(next.x - p.x, next.y - p.y))
  })
  return distances
}

export function distanceAround(options: Pick<SolidOptions, 'shape' | 'outline' | 'size'>) {
  return distancesAround(placeOutline(options)).at(-1)!
}

/** Builds a closed solid in metres. The origin is at the bottom centre and the front faces +Z, as glTF expects. */
export function buildSolid({ shape, outline, size: finalSize, rounding: roundingPercent, regions }: SolidOptions) {
  // Work with the longest side at 1 so tolerances behave the same for a coin and a house.
  const metres = Math.max(finalSize.width, finalSize.height, finalSize.depth)
  const size = {
    width: finalSize.width / metres,
    height: finalSize.height / metres,
    depth: finalSize.depth / metres,
  }
  const placed = placeOutline({ shape, outline, size })
  const longest = Math.max(size.width, size.height)
  const wantedRounding = Math.min((roundingPercent / 100) * longest, size.depth * 0.49)
  const rounding = wantedRounding > 0 ? safeRounding(placed, wantedRounding) : 0
  const wallZ = size.depth / 2 - rounding

  const extruded = new ExtrudeGeometry(new OutlineShape(placed.map((p) => new Vector2(p.x, p.y))), {
    depth: wallZ * 2,
    bevelEnabled: rounding > 0,
    bevelSize: rounding,
    bevelThickness: rounding,
    bevelOffset: -rounding,
    bevelSegments: 3,
    steps: 1,
  })
  extruded.translate(0, 0, -wallZ)

  const solid = toCreasedNormals(extruded, SMOOTH_BELOW)
  const position = solid.getAttribute('position')
  const normal = solid.getAttribute('normal')
  const uv = new Float32Array(position.count * 2)
  const tolerance = size.depth * 1e-4
  const inset = Math.min(longest * EDGE_COLOUR_INSET, Math.min(size.width, size.height) * 0.1)
  const around = distancesAround(placed)

  function nearestCorner(i: number) {
    let nearest = 0
    let shortest = Infinity
    placed.forEach((p, corner) => {
      const gap = (p.x - position.getX(i)) ** 2 + (p.y - position.getY(i)) ** 2
      if (gap < shortest) [nearest, shortest] = [corner, gap]
    })
    return nearest
  }

  function writeUv(i: number, side: SideName, u: number, v: number) {
    const { u0, v0, u1, v1 } = regions[side]!
    const [across, down] = [u, v].map((n) => Math.min(1 + CELL_BORDER / 2, Math.max(-CELL_BORDER / 2, n)))
    uv[i * 2] = u0 + (u1 - u0) * across
    uv[i * 2 + 1] = v0 + (v1 - v0) * down
  }

  function writeFlatUv(i: number, side: 'front' | 'back') {
    const x = (position.getX(i) - normal.getX(i) * inset) / size.width
    const y = (position.getY(i) - normal.getY(i) * inset) / size.height
    writeUv(i, side, side === 'front' ? 0.5 + x : 0.5 - x, 1 - y)
  }

  function writeBoxWallUv(i: number, side: SideName) {
    const across = position.getX(i) / size.width + 0.5
    const up = position.getY(i) / size.height
    const forward = position.getZ(i) / (wallZ * 2) + 0.5
    if (side === 'right') writeUv(i, side, 1 - forward, 1 - up)
    else if (side === 'left') writeUv(i, side, forward, 1 - up)
    else if (side === 'top') writeUv(i, side, across, forward)
    else writeUv(i, side, across, 1 - forward)
  }

  for (let i = 0; i < position.count; i += 3) {
    const corners = [i, i + 1, i + 2]
    const zs = corners.map((c) => position.getZ(c))
    const isFront = zs.every((z) => z >= wallZ - tolerance)
    const isBack = zs.every((z) => z <= -wallZ + tolerance)

    if (isFront || isBack) {
      // Smoothing tilts normals where flat faces meet rounded edges, which shades the picture unevenly.
      const isFlat = Math.max(...zs) - Math.min(...zs) < 1e-6
      if (isFlat) corners.forEach((c) => normal.setXYZ(c, 0, 0, isFront ? 1 : -1))
      corners.forEach((c) => writeFlatUv(c, isFront ? 'front' : 'back'))
    } else if (shape === 'box') {
      const [x, y] = [0, 1].map((axis) => corners.reduce((sum, c) => sum + normal.getComponent(c, axis), 0))
      const side = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'top' : 'bottom'
      corners.forEach((c) => writeBoxWallUv(c, side))
    } else if (regions.edge) {
      const nearest = corners.map(nearestCorner)
      const closesLoop = nearest.includes(0) && nearest.includes(placed.length - 1)
      corners.forEach((c, n) => {
        const distance = nearest[n] === 0 && closesLoop ? around[placed.length] : around[nearest[n]]
        writeUv(c, 'edge', distance / around[placed.length], 0.5 - position.getZ(c) / (wallZ * 2))
      })
    } else {
      corners.forEach((c) => writeFlatUv(c, 'front'))
    }
  }

  solid.setAttribute('uv', new BufferAttribute(uv, 2))
  solid.clearGroups()
  const geometry = mergeVertices(solid, 1e-5)
  geometry.scale(metres, metres, metres)
  if (solid !== extruded) solid.dispose()
  extruded.dispose()
  return { geometry, isRoundingReduced: rounding < wantedRounding }
}
