import { pictureSources, toSceneObject, type PopmeshConfig } from './config.js'
import { createModel, disposeModel } from './model.js'
import { loadPicture } from './picture.js'
import { createStage, type StageOptions } from './stage.js'

export type { PopmeshConfig, SideConfig, Spot } from './config.js'
export type { Adjustment, Shape, SideName, Size } from './scene.js'

function toHex(color: string) {
  const context = document.createElement('canvas').getContext('2d')!
  const readings = ['#000000', '#ffffff'].map((before) => {
    context.fillStyle = before
    context.fillStyle = color
    return context.fillStyle
  })
  if (readings[0] !== readings[1]) throw new Error(`"${color}" is not a CSS colour.`)
  context.fillRect(0, 0, 1, 1)
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`
}

async function prepare(config: PopmeshConfig) {
  const sources = pictureSources(config)
  const images = new Map(await Promise.all(sources.map(async (src) => [src, await loadPicture(src)] as const)))
  const object = toSceneObject(
    config,
    (src) => {
      const { naturalWidth: width, naturalHeight: height } = images.get(src)!
      return { width, height }
    },
    toHex,
  )
  return { object, images }
}

/** Builds a three.js mesh to add to your own scene. Call `dispose` when you are finished with it. */
export async function createPopmesh(config: PopmeshConfig, { textureSize = 1024 }: { textureSize?: number } = {}) {
  const { object, images } = await prepare(config)
  const model = createModel(object, images, textureSize)
  return { mesh: model.mesh, dispose: () => disposeModel(model) }
}

export type ViewerOptions = StageOptions

/** Shows models in an element that people can drag to rotate. The element needs a size and a CSS position. */
export function createViewer(container: HTMLElement, options?: ViewerOptions) {
  const stage = createStage(container, options)
  let latest = 0
  return {
    /** Loads and shows a model. If a newer call starts first, the older one is dropped. */
    async show(config: PopmeshConfig) {
      const request = ++latest
      const { object, images } = await prepare(config)
      if (request === latest) stage.show([object], images)
    },
    dispose() {
      latest = -1
      stage.dispose()
    },
  }
}
