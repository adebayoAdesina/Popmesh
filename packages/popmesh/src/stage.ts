import {
  Box3,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  Sphere,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createModel, disposeModel, type Model } from './model.js'
import { sizeOf, type SceneObject, type SideName } from './scene.js'
import type { Images } from './texture.js'

const viewDirections: Record<SideName, Vector3> = {
  front: new Vector3(-0.55, 0.3, 0.8),
  back: new Vector3(0.4, 0.2, -1),
  left: new Vector3(-1, 0.15, 0.15),
  right: new Vector3(1, 0.15, 0.15),
  top: new Vector3(0, 1, 0.15),
  bottom: new Vector3(0, -1, 0.15),
  edge: new Vector3(-0.9, 0.5, 0.45),
}

export type Stage = ReturnType<typeof createStage>

/** Owns the 3D view: one renderer, the models on show and the camera. */
export type StageOptions = { label?: string; textureSize?: number; canZoom?: boolean }

export function createStage(
  container: HTMLElement,
  { label = '3D preview. Drag to rotate, scroll to zoom.', textureSize = 1024, canZoom = true }: StageOptions = {},
) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  const scene = new Scene()
  const camera = new PerspectiveCamera(35, 1, 0.01, 50)
  const controls = new OrbitControls(camera, renderer.domElement)
  const keyLight = new DirectionalLight('white', 1.6)
  keyLight.position.set(1.5, 2, 3)
  // Attached to the camera so every side is as readable as the front.
  camera.add(keyLight)
  scene.add(new HemisphereLight('white', 'silver', 2.4), camera)

  const models = new Map<string, { object: SceneObject; model: Model }>()
  let framedRadius = 0
  let direction = viewDirections.front

  const render = () => renderer.render(scene, camera)
  controls.addEventListener('change', render)

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.domElement.setAttribute('aria-label', label)
  renderer.domElement.setAttribute('role', 'img')
  Object.assign(renderer.domElement.style, { position: 'absolute', inset: '0' })
  controls.enableZoom = canZoom
  container.append(renderer.domElement)

  const observer = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = container
    if (!clientWidth || !clientHeight) return
    renderer.setSize(clientWidth, clientHeight)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    render()
  })
  observer.observe(container)

  function measure() {
    const box = new Box3()
    for (const { model } of models.values()) box.expandByObject(model.mesh)
    return box.getBoundingSphere(new Sphere())
  }

  function frame() {
    if (models.size === 0) return
    const { center, radius } = measure()
    const halfAngle = (camera.fov * Math.PI) / 360
    const distance = (radius * 1.1) / Math.sin(Math.min(halfAngle, Math.atan(Math.tan(halfAngle) * camera.aspect)))
    framedRadius = radius
    camera.near = radius / 100
    camera.far = distance * 10
    camera.updateProjectionMatrix()
    controls.minDistance = radius * 0.8
    controls.maxDistance = distance * 3
    controls.target.copy(center)
    camera.position.copy(direction).normalize().multiplyScalar(distance).add(center)
    controls.update()
    render()
  }

  function remove(id: string) {
    const shown = models.get(id)
    if (!shown) return
    scene.remove(shown.model.mesh)
    disposeModel(shown.model)
    models.delete(id)
  }

  return {
    frame,
    lookAt(side: SideName) {
      direction = viewDirections[side]
      frame()
    },
    /** Shows these objects in a row, rebuilding only the ones that changed. */
    show(objects: SceneObject[], images: Images) {
      const isNewSelection = objects.length !== models.size || objects.some(({ id }) => !models.has(id))
      const wanted = new Set(objects.map(({ id }) => id))
      for (const id of [...models.keys()]) if (!wanted.has(id)) remove(id)

      for (const object of objects) {
        if (models.get(object.id)?.object === object) continue
        const model = createModel(object, images, textureSize)
        remove(object.id)
        models.set(object.id, { object, model })
        scene.add(model.mesh)
      }

      const sizes = objects.map(sizeOf)
      const gap = Math.max(...sizes.map(({ width }) => width), 0) * 0.2
      let left = -(sizes.reduce((sum, { width }) => sum + width, 0) + gap * (sizes.length - 1)) / 2
      objects.forEach(({ id }, i) => {
        models.get(id)!.model.mesh.position.x = left + sizes[i].width / 2
        left += sizes[i].width + gap
      })

      const growth = models.size ? measure().radius / framedRadius : 1
      if (isNewSelection || growth > 1.4 || growth < 0.6) frame()
      else render()
    },
    isRoundingReduced(id: string) {
      return models.get(id)?.model.isRoundingReduced ?? false
    },
    dispose() {
      observer.disconnect()
      controls.dispose()
      for (const id of [...models.keys()]) remove(id)
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
