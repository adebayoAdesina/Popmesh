import { createModel, disposeModel } from '@core/model'
import type { SceneObject } from '@core/scene'
import type { Images } from '@core/texture'
import { zipSync } from 'fflate'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'

const EXPORT_TEXTURE_SIZE = 2048

async function exportGlb(object: SceneObject, images: Images) {
  const model = createModel(object, images, EXPORT_TEXTURE_SIZE)
  try {
    model.mesh.name = object.name
    return (await new GLTFExporter().parseAsync(model.mesh, { binary: true })) as ArrayBuffer
  } finally {
    disposeModel(model)
  }
}

export function fileNames(names: string[]) {
  const taken = new Set<string>()
  return names.map((name) => {
    const base = name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'object'
    let candidate = base
    for (let copy = 2; taken.has(candidate.toLowerCase()); copy++) candidate = `${base}-${copy}`
    taken.add(candidate.toLowerCase())
    return `${candidate}.glb`
  })
}

function saveFile(contents: BlobPart, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export async function downloadGlb(object: SceneObject, images: Images) {
  saveFile(await exportGlb(object, images), 'model/gltf-binary', fileNames([object.name])[0])
}

export async function downloadAll(objects: SceneObject[], images: Images) {
  const names = fileNames(objects.map((object) => object.name))
  const files: Record<string, Uint8Array> = {}
  for (const [i, object] of objects.entries()) files[names[i]] = new Uint8Array(await exportGlb(object, images))
  // The textures inside are already compressed, so squeezing them again only costs time.
  saveFile(zipSync(files, { level: 0 }) as Uint8Array<ArrayBuffer>, 'application/zip', 'popmesh.zip')
}
