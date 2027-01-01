import { configureStore, createSlice, nanoid, original, type Draft, type PayloadAction } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import {
  bendCurve,
  flattenOutline,
  insertPoint,
  moveHandle,
  removePoint,
  smoothPoint,
  toCurve,
  toLine,
  type HandleSide,
} from '@core/curve'
import { boundsOf, type Point } from '@core/outline'
import type { Picture } from '@/lib/picture'
import {
  createObject,
  defaultCorners,
  fillChoices,
  frontProportions,
  noAdjustment,
  sidesOf,
  type Adjustment,
  type FillKind,
  type SceneObject,
  type Shape,
  type SideName,
  type Size,
} from '@core/scene'

type Snapshot = { objects: SceneObject[]; selectedId: string }

type EditorState = Snapshot & {
  pictures: Picture[]
  selectedSide: SideName
  undoSteps: Snapshot[]
  /** Names the edit in progress, so dragging or sliding becomes one undo step. */
  currentEdit: string | null
}

const initialState: EditorState = {
  pictures: [],
  objects: [],
  selectedId: '',
  selectedSide: 'front',
  undoSteps: [],
  currentEdit: null,
}

const UNDO_LIMIT = 100

function remember(state: Draft<EditorState>, edit: string | null = null) {
  if (edit && edit === state.currentEdit) return
  const before = original(state)!
  state.undoSteps.push({ objects: before.objects, selectedId: before.selectedId })
  if (state.undoSteps.length > UNDO_LIMIT) state.undoSteps.shift()
  state.currentEdit = edit
}

function selectedObject(state: Draft<EditorState>) {
  return state.objects.find((object) => object.id === state.selectedId)!
}

const editor = createSlice({
  name: 'editor',
  initialState,
  reducers: {
    projectStarted(_, { payload }: PayloadAction<Picture>) {
      const first = createObject(nanoid(), payload.name || 'Object 1', payload)
      return { ...initialState, pictures: [payload], objects: [first], selectedId: first.id }
    },
    objectAdded(state) {
      remember(state)
      const pictureId = selectedObject(state).sides.front.pictureId
      const picture = state.pictures.find((candidate) => candidate.id === pictureId)!
      const names = new Set(state.objects.map((object) => object.name))
      let number = state.objects.length + 1
      while (names.has(`Object ${number}`)) number++
      const added = createObject(nanoid(), `Object ${number}`, picture)
      state.objects.push(added)
      state.selectedId = added.id
      state.selectedSide = 'front'
    },
    objectRemoved(state) {
      if (state.objects.length < 2) return
      remember(state)
      const index = state.objects.findIndex((object) => object.id === state.selectedId)
      state.objects.splice(index, 1)
      state.selectedId = state.objects[Math.min(index, state.objects.length - 1)].id
      state.selectedSide = 'front'
    },
    objectSelected(state, { payload }: PayloadAction<string>) {
      state.selectedId = payload
      state.selectedSide = 'front'
      state.currentEdit = null
    },
    objectRenamed(state, { payload }: PayloadAction<string>) {
      remember(state)
      selectedObject(state).name = payload
    },
    shapeChanged(state, { payload }: PayloadAction<Shape>) {
      remember(state)
      const object = selectedObject(state)
      object.shape = payload
      const { front, back } = object.sides
      if (payload === 'box') {
        if (back.kind === 'mirror') back.kind = 'copy'
        if (object.outline.isClosed) {
          const { minX, minY, width, height } = boundsOf(flattenOutline(object.outline.points))
          front.corners = [
            { x: minX, y: minY },
            { x: minX + width, y: minY },
            { x: minX + width, y: minY + height },
            { x: minX, y: minY + height },
          ]
        }
      } else {
        front.kind = 'picture'
        if (back.kind === 'copy') back.kind = 'mirror'
      }
      if (!sidesOf(payload).includes(state.selectedSide)) state.selectedSide = 'front'
    },
    sizeChanged(state, { payload }: PayloadAction<Size>) {
      remember(state)
      const object = selectedObject(state)
      const { width, height } = frontProportions(object)
      object.widthFactor = payload.width / width
      object.heightFactor = payload.height / height
      object.depth = payload.depth
    },
    roundingChanged(state, { payload }: PayloadAction<number>) {
      remember(state, 'rounding')
      selectedObject(state).rounding = payload
    },
    sideSelected(state, { payload }: PayloadAction<SideName>) {
      state.selectedSide = payload
      state.currentEdit = null
    },
    fillKindChanged(state, { payload }: PayloadAction<FillKind>) {
      const object = selectedObject(state)
      if (!fillChoices(object.shape, state.selectedSide).includes(payload)) return
      remember(state)
      object.sides[state.selectedSide].kind = payload
    },
    colourChanged(state, { payload }: PayloadAction<string>) {
      remember(state, 'colour')
      selectedObject(state).sides[state.selectedSide].colour = payload
    },
    pictureAdded(state, { payload }: PayloadAction<Picture>) {
      state.pictures.push(payload)
    },
    pictureLinked(state, { payload }: PayloadAction<{ id: string; link: string | undefined }>) {
      state.pictures.find((picture) => picture.id === payload.id)!.link = payload.link
    },
    sidePictureChosen(state, { payload }: PayloadAction<string>) {
      const object = selectedObject(state)
      const fill = object.sides[state.selectedSide]
      if (fill.pictureId === payload) return
      remember(state)
      const picture = state.pictures.find((candidate) => candidate.id === payload)!
      fill.pictureId = picture.id
      fill.corners = defaultCorners(picture)
      if (state.selectedSide === 'front') object.outline = { points: [], isClosed: false }
    },
    cornersTurned(state) {
      remember(state)
      const fill = selectedObject(state).sides[state.selectedSide]
      fill.corners = [fill.corners[3], ...fill.corners.slice(0, 3)]
    },
    adjustmentChanged(state, { payload }: PayloadAction<Partial<Adjustment>>) {
      remember(state, `adjust ${Object.keys(payload).join()}`)
      Object.assign(selectedObject(state).sides[state.selectedSide].adjustment, payload)
    },
    adjustmentReset(state) {
      remember(state)
      selectedObject(state).sides[state.selectedSide].adjustment = noAdjustment
    },
    cornerMoved(state, { payload }: PayloadAction<{ index: number; point: Point }>) {
      remember(state, `corner ${payload.index}`)
      selectedObject(state).sides[state.selectedSide].corners[payload.index] = payload.point
    },
    pointAdded(state, { payload }: PayloadAction<Point>) {
      remember(state)
      selectedObject(state).outline.points.push(payload)
    },
    pointInserted(state, { payload }: PayloadAction<{ index: number; point: Point }>) {
      // Shares its name with pointMoved, so pressing a line and dragging is a single step.
      state.currentEdit = null
      remember(state, `point ${payload.index}`)
      insertPoint(selectedObject(state).outline.points, payload.index - 1, payload.point)
    },
    pointMoved(state, { payload }: PayloadAction<{ index: number; point: Point }>) {
      remember(state, `point ${payload.index}`)
      Object.assign(selectedObject(state).outline.points[payload.index], payload.point)
    },
    pointRemoved(state, { payload }: PayloadAction<number>) {
      remember(state)
      const { outline } = selectedObject(state)
      removePoint(outline.points, payload, outline.isClosed)
      if (outline.points.length < 3 && outline.isClosed) {
        toLine(outline.points, outline.points.length - 1)
        outline.isClosed = false
      }
    },
    handleMoved(state, { payload }: PayloadAction<{ index: number; side: HandleSide; offset: Point }>) {
      remember(state, `handle ${payload.index} ${payload.side}`)
      moveHandle(selectedObject(state).outline.points, payload.index, payload.side, payload.offset)
    },
    curveBent(state, { payload }: PayloadAction<{ line: number; share: number; target: Point }>) {
      remember(state, `bend ${payload.line}`)
      bendCurve(selectedObject(state).outline.points, payload.line, payload.share, payload.target)
    },
    lineConverted(state, { payload }: PayloadAction<{ line: number; to: 'curve' | 'line' }>) {
      remember(state)
      const { points } = selectedObject(state).outline
      if (payload.to === 'curve') toCurve(points, payload.line)
      else toLine(points, payload.line)
    },
    pointStyled(state, { payload }: PayloadAction<{ index: number; isSmooth: boolean }>) {
      remember(state)
      const { points, isClosed } = selectedObject(state).outline
      if (payload.isSmooth) smoothPoint(points, payload.index, isClosed)
      else delete points[payload.index].isSmooth
    },
    outlineConverted(state, { payload }: PayloadAction<'curves' | 'lines'>) {
      remember(state)
      const { points, isClosed } = selectedObject(state).outline
      points.forEach((_, i) => (payload === 'curves' ? smoothPoint(points, i, isClosed) : toLine(points, i)))
    },
    outlineClosed(state) {
      const { outline } = selectedObject(state)
      if (outline.isClosed || outline.points.length < 3) return
      remember(state)
      outline.isClosed = true
    },
    outlineCleared(state) {
      remember(state)
      selectedObject(state).outline = { points: [], isClosed: false }
    },
    editFinished(state) {
      state.currentEdit = null
    },
    undone(state) {
      const previous = state.undoSteps.pop()
      if (!previous) return
      state.objects = previous.objects
      state.selectedId = previous.selectedId
      state.currentEdit = null
      if (!sidesOf(selectedObject(state).shape).includes(state.selectedSide)) state.selectedSide = 'front'
    },
  },
})

export const editorActions = editor.actions
export const editorReducer = editor.reducer
export const store = configureStore({ reducer: { editor: editorReducer } })

type RootState = ReturnType<typeof store.getState>
export const useEditor = useSelector.withTypes<RootState>()
export const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>()
export const selectObject = ({ editor }: RootState) =>
  editor.objects.find((object) => object.id === editor.selectedId)
