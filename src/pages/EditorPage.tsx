import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import IconTrash from '~icons/lucide/trash-2'
import IconUndo from '~icons/lucide/undo-2'
import { AreaCanvas } from '@/components/AreaCanvas'
import { Choices } from '@/components/Choices'
import { DownloadButtons } from '@/components/DownloadButtons'
import { GitHubLink } from '@/components/GitHubLink'
import { Logo } from '@/components/Logo'
import { ModelPreview } from '@/components/ModelPreview'
import { ObjectBar } from '@/components/ObjectBar'
import { SettingSlider } from '@/components/SettingSlider'
import { SidePanel } from '@/components/SidePanel'
import { SizeForm } from '@/components/SizeForm'
import { Button } from '@/components/ui/button'
import type { Picture } from '@/lib/picture'
import { loadPicture } from '@core/picture'
import { objectProblem, picturesUsedBy, sideLabels, usesOutline, type SceneObject } from '@core/scene'
import type { Images } from '@core/texture'
import { editorActions, selectObject, useAppDispatch, useEditor } from '@/store'

export function EditorPage() {
  const object = useEditor(selectObject)
  return object ? <Editor object={object} /> : <Navigate to="/" replace />
}

function useImages(pictures: Picture[]): Images {
  const [images, setImages] = useState<Images>(new Map())
  useEffect(() => {
    let isCurrent = true
    for (const { id, url } of pictures) {
      if (images.has(id)) continue
      void loadPicture(url).then((image) => {
        if (isCurrent) setImages((loaded) => new Map(loaded).set(id, image))
      })
    }
    return () => {
      isCurrent = false
    }
  }, [pictures, images])
  return images
}

function useEditorShortcuts(hasWork: boolean) {
  const dispatch = useAppDispatch()
  useEffect(() => {
    function undoWithKeyboard(event: KeyboardEvent) {
      const isTyping = event.target instanceof HTMLInputElement && ['text', 'number'].includes(event.target.type)
      if (isTyping || event.shiftKey || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return
      event.preventDefault()
      dispatch(editorActions.undone())
    }
    window.addEventListener('keydown', undoWithKeyboard)
    return () => window.removeEventListener('keydown', undoWithKeyboard)
  }, [dispatch])

  useEffect(() => {
    if (!hasWork) return
    const confirmLeaving = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', confirmLeaving)
    return () => window.removeEventListener('beforeunload', confirmLeaving)
  }, [hasWork])
}

function outlineHint(pointCount: number, isClosed: boolean) {
  if (isClosed) return 'Drag points to adjust. Right-click a line or point for curves and more.'
  if (pointCount === 0) return 'Click around the edge of the object to place points.'
  if (pointCount < 3) return 'Keep going around the edge.'
  return 'Click the first point again to close the outline.'
}

function Editor({ object }: { object: SceneObject }) {
  const { pictures, objects, selectedSide: side, undoSteps } = useEditor((state) => state.editor)
  const dispatch = useAppDispatch()
  const images = useImages(pictures)
  const [showsAll, setShowsAll] = useState(false)
  const [isRoundingReduced, setIsRoundingReduced] = useState(false)
  useEditorShortcuts(undoSteps.length > 0)

  const shown = useMemo(
    () =>
      (showsAll ? objects : [object]).filter(
        (candidate) => !objectProblem(candidate) && picturesUsedBy(candidate).every((id) => images.has(id)),
      ),
    [showsAll, objects, object, images],
  )

  const fill = object.sides[side]
  const problem = objectProblem(object)
  const isOutlined = usesOutline(object, side)
  const { points, isClosed } = object.outline
  const picture = pictures.find((candidate) => candidate.id === fill.pictureId)!
  const sideProblem = problem?.side === side && !(isOutlined && !isClosed) ? problem.message : null
  const areaHint = isOutlined ? outlineHint(points.length, isClosed) : 'Drag the corners around the area. Corner 1 is its top left.'
  const hint = fill.kind === 'picture' ? areaHint : `The ${sideLabels[side].toLowerCase()} does not use a picture.`
  const otherOutlines = objects
    .filter(
      (other) =>
        other.id !== object.id &&
        other.shape === 'cutout' &&
        other.outline.isClosed &&
        other.sides.front.pictureId === fill.pictureId,
    )
    .map((other) => other.outline.points)

  return (
    <div className="flex min-h-svh flex-col lg:h-svh">
      <header className="flex items-center gap-3 border-b bg-card px-4 py-1 sm:gap-6">
        <Logo hidesNameOnPhones />
        <ObjectBar />
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          disabled={undoSteps.length === 0}
          onClick={() => dispatch(editorActions.undone())}
        >
          <IconUndo aria-hidden />
        </Button>
        <GitHubLink />
      </header>

      <main className="grid flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_20rem]">
        <section aria-label="Picture" className="flex min-h-0 flex-col lg:border-r">
          <div className="flex min-h-15 items-center justify-between gap-3 border-b bg-card px-4 py-2">
            <p
              role={sideProblem ? 'alert' : undefined}
              className={`text-sm ${sideProblem ? 'text-destructive' : 'text-muted-foreground'}`}
            >
              {sideProblem ?? hint}
            </p>
            {isOutlined && points.length > 0 && (
              <Button
                variant="ghost"
                size="icon-lg"
                aria-label="Clear outline"
                title="Clear outline"
                onClick={() => dispatch(editorActions.outlineCleared())}
              >
                <IconTrash aria-hidden />
              </Button>
            )}
          </div>
          <div className="relative min-h-[55svh] flex-1 bg-muted lg:min-h-0">
            {fill.kind === 'picture' ? (
              <AreaCanvas
                key={`${object.id} ${side} ${picture.id}`}
                picture={picture}
                mode={isOutlined ? 'outline' : 'corners'}
                points={isOutlined ? points : fill.corners}
                isClosed={!isOutlined || isClosed}
                hasProblem={sideProblem !== null}
                otherOutlines={otherOutlines}
              />
            ) : (
              <p className="absolute inset-0 grid place-content-center p-8 text-center text-sm text-muted-foreground">
                Choose “Picture” for this side to mark an area here.
              </p>
            )}
          </div>
        </section>

        <section aria-label="3D preview" className="flex min-h-0 flex-col border-t lg:border-t-0 lg:border-r">
          <div className="flex min-h-15 items-center justify-between gap-3 border-b bg-card px-4 py-2 text-sm text-muted-foreground">
            <p>{shown.length ? 'Drag to rotate, scroll to zoom.' : '3D preview'}</p>
            {objects.length > 1 && (
              <label className="flex shrink-0 items-center gap-2 text-foreground">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={showsAll}
                  onChange={(event) => setShowsAll(event.target.checked)}
                />
                Show all
              </label>
            )}
          </div>
          <div className="relative min-h-[55svh] flex-1 lg:min-h-0">
            {shown.length ? (
              <ModelPreview
                objects={shown}
                images={images}
                selectedId={object.id}
                side={side}
                onRoundingReduced={setIsRoundingReduced}
              />
            ) : (
              <p className="absolute inset-0 grid place-content-center p-8 text-center text-sm text-muted-foreground">
                {problem?.message ?? 'Loading the picture…'}
              </p>
            )}
          </div>
        </section>

        <aside aria-label="Object settings" className="flex min-h-0 flex-col border-t bg-card lg:border-t-0">
          <div className="grid flex-1 content-start gap-6 p-4 lg:overflow-y-auto">
            <Choices
              label="Shape"
              className="grid-cols-2"
              value={object.shape}
              options={[
                { value: 'cutout', label: 'Cutout' },
                { value: 'box', label: 'Box' },
              ]}
              onChange={(shape) => dispatch(editorActions.shapeChanged(shape))}
            />
            <SidePanel object={object} />
            <SizeForm key={object.id} object={object} canResizeFront={object.shape === 'box' || isClosed} />
            <SettingSlider
              label="Rounded edges"
              min={0}
              max={10}
              step={0.5}
              value={object.rounding}
              hint={isRoundingReduced ? 'Reduced to fit the narrow parts' : 'Set to 0% for sharp edges'}
              onChange={(value) => dispatch(editorActions.roundingChanged(value))}
            />
          </div>
          <DownloadButtons key={object.id} images={images} />
        </aside>
      </main>
    </div>
  )
}
