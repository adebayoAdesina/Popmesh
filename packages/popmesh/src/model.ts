import { CanvasTexture, Mesh, MeshStandardMaterial, SRGBColorSpace } from 'three'
import { flattenOutline } from './curve.js'
import { sizeOf, type SceneObject } from './scene.js'
import { buildSolid } from './solid.js'
import { paintSheet, type Images } from './texture.js'

export function createModel(object: SceneObject, images: Images, maxTextureSize: number) {
  const { canvas, regions } = paintSheet(object, images, maxTextureSize)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.flipY = false
  texture.anisotropy = 4
  const { geometry, isRoundingReduced } = buildSolid({
    shape: object.shape,
    outline: flattenOutline(object.outline.points),
    size: sizeOf(object),
    rounding: object.rounding,
    regions,
  })
  const material = new MeshStandardMaterial({ map: texture, roughness: 0.8, metalness: 0 })
  return { mesh: new Mesh(geometry, material), isRoundingReduced }
}

export type Model = ReturnType<typeof createModel>

export function disposeModel({ mesh }: Model) {
  mesh.geometry.dispose()
  mesh.material.map?.dispose()
  mesh.material.dispose()
}
