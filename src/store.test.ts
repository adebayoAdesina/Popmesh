import { configureStore } from '@reduxjs/toolkit'
import { beforeEach, describe, expect, it } from 'vitest'
import { fileNames } from '@/lib/export'
import { objectProblem, sizeOf } from '@core/scene'
import { editorActions as actions, editorReducer } from './store'

const picture = { id: 'p1', url: 'blob:1', name: 'Crate', fileName: 'Crate.jpg', width: 400, height: 200 }
let store: ReturnType<typeof createStore>
const createStore = () => configureStore({ reducer: { editor: editorReducer } })
const state = () => store.getState().editor
const selected = () => state().objects.find((object) => object.id === state().selectedId)!

function outlineRectangle() {
  for (const [x, y] of [[100, 50], [300, 50], [300, 150], [100, 150]]) store.dispatch(actions.pointAdded({ x, y }))
  store.dispatch(actions.outlineClosed())
}

beforeEach(() => {
  store = createStore()
  store.dispatch(actions.projectStarted(picture))
})

describe('undo', () => {
  it('treats a whole drag as one step and separate drags as two', () => {
    outlineRectangle()
    const steps = state().undoSteps.length
    for (let x = 100; x > 90; x--) store.dispatch(actions.pointMoved({ index: 0, point: { x, y: 50 } }))
    expect(state().undoSteps.length).toBe(steps + 1)
    store.dispatch(actions.editFinished())
    store.dispatch(actions.pointMoved({ index: 0, point: { x: 10, y: 50 } }))
    expect(state().undoSteps.length).toBe(steps + 2)
    store.dispatch(actions.undone())
    expect(selected().outline.points[0].x).toBe(91)
    store.dispatch(actions.undone())
    expect(selected().outline.points[0].x).toBe(100)
  })

  it('brings back a removed object', () => {
    outlineRectangle()
    store.dispatch(actions.objectAdded())
    const { id } = selected()
    store.dispatch(actions.objectRemoved())
    expect(state().objects).toHaveLength(1)
    store.dispatch(actions.undone())
    expect(selected().id).toBe(id)
  })
})

describe('curves', () => {
  it('keeps a point\'s handles when it moves, and undoes a conversion in one step', () => {
    outlineRectangle()
    store.dispatch(actions.lineConverted({ line: 0, to: 'curve' }))
    const handle = selected().outline.points[0].out
    store.dispatch(actions.pointMoved({ index: 0, point: { x: 90, y: 40 } }))
    expect(selected().outline.points[0]).toEqual({ x: 90, y: 40, out: handle })
    store.dispatch(actions.undone())
    store.dispatch(actions.undone())
    expect(selected().outline.points[0]).toEqual({ x: 100, y: 50 })
  })

  it('reopens cleanly when too few points are left', () => {
    outlineRectangle()
    store.dispatch(actions.outlineConverted('curves'))
    store.dispatch(actions.pointRemoved(3))
    store.dispatch(actions.pointRemoved(2))
    const { points, isClosed } = selected().outline
    expect(isClosed).toBe(false)
    expect(points[0].in).toBeUndefined()
    expect(points[1].out).toBeUndefined()
  })

  it('measures the size around the curves, not just the points', () => {
    outlineRectangle()
    store.dispatch(actions.lineConverted({ line: 0, to: 'curve' }))
    store.dispatch(actions.curveBent({ line: 0, share: 0.5, target: { x: 200, y: 0 } }))
    expect(sizeOf(selected()).height).toBeCloseTo(0.75, 1)
  })
})

describe('objects', () => {
  it('keeps edits to one object away from the others', () => {
    outlineRectangle()
    const first = selected()
    store.dispatch(actions.objectAdded())
    store.dispatch(actions.sizeChanged({ width: 3, height: 3, depth: 3 }))
    expect(state().objects[0]).toEqual(first)
    expect(state().objects.map((object) => object.name)).toEqual(['Crate', 'Object 2'])
  })

  it('applies sizes in metres and keeps them when the shape changes', () => {
    outlineRectangle()
    expect(sizeOf(selected())).toEqual({ width: 1, height: 0.5, depth: 0.15 })
    store.dispatch(actions.sizeChanged({ width: 4, height: 1, depth: 2 }))
    store.dispatch(actions.shapeChanged('box'))
    const { width, height, depth } = sizeOf(selected())
    expect([width, height, depth]).toEqual([expect.closeTo(4), expect.closeTo(1), 2])
    expect(objectProblem(selected())).toBeNull()
  })

  it('switches the back between a readable copy and a matching silhouette', () => {
    store.dispatch(actions.shapeChanged('box'))
    expect(selected().sides.back.kind).toBe('copy')
    store.dispatch(actions.sideSelected('left'))
    store.dispatch(actions.shapeChanged('cutout'))
    expect(selected().sides.back.kind).toBe('mirror')
    expect(state().selectedSide).toBe('front')
  })
})

it('gives every file its own name', () => {
  expect(fileNames(['Red star', 'red-star', 'Étoile', '!!'])).toEqual([
    'Red-star.glb',
    'red-star-2.glb',
    'Étoile.glb',
    'object.glb',
  ])
})
