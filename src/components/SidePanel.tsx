import IconChevron from '~icons/lucide/chevron-down'
import IconImage from '~icons/lucide/image-up'
import IconRotate from '~icons/lucide/rotate-cw'
import { Choices } from '@/components/Choices'
import { PicturePicker } from '@/components/PicturePicker'
import { SettingSlider } from '@/components/SettingSlider'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  fillChoices,
  isCopy,
  objectProblem,
  oppositeOf,
  sideLabels,
  sidesOf,
  usesOutline,
  type FillKind,
  type SceneObject,
  type SideName,
} from '@core/scene'
import { cn } from '@/lib/utils'
import { editorActions, useAppDispatch, useEditor } from '@/store'

const percent = (share: number) => Math.round(share * 100)

function labelFill(kind: FillKind, side: SideName) {
  const opposite = oppositeOf(side)
  const oppositeName = opposite ? sideLabels[opposite].toLowerCase() : ''
  const labels: Record<FillKind, string> = {
    picture: 'Picture',
    colour: 'Pick a colour',
    match: 'Average colour',
    stretch: 'Outline colours',
    copy: `Copy of ${oppositeName}`,
    mirror: `Mirrored ${oppositeName}`,
  }
  return labels[kind]
}

export function SidePanel({ object }: { object: SceneObject }) {
  const { pictures, selectedSide: side } = useEditor((state) => state.editor)
  const dispatch = useAppDispatch()
  const fill = object.sides[side]
  const { adjustment } = fill
  const problem = objectProblem(object)
  const opposite = oppositeOf(side)
  const choices = fillChoices(object.shape, side)
  const isOutlined = usesOutline(object, side)

  return (
    <section aria-label="Sides" className="grid gap-4">
      <Choices
        label="Sides"
        value={side}
        options={sidesOf(object.shape).map((name) => ({
          value: name,
          label: sideLabels[name],
          hasProblem: problem?.side === name && (name !== 'front' || object.shape === 'box' || object.outline.isClosed),
        }))}
        onChange={(name) => dispatch(editorActions.sideSelected(name))}
      />

      {choices.length > 1 && (
        <Choices
          label={`What goes on the ${sideLabels[side].toLowerCase()}`}
          className="grid-cols-2"
          value={fill.kind}
          options={choices.map((kind) => ({
            value: kind,
            label: labelFill(kind, side),
            // Two sides copying each other would leave neither with a picture.
            disabled: (kind === 'copy' || kind === 'mirror') && opposite && isCopy(object.sides[opposite]),
          }))}
          onChange={(kind) => dispatch(editorActions.fillKindChanged(kind))}
        />
      )}

      {fill.kind === 'colour' && (
        <div className="flex items-center justify-between">
          <Label htmlFor="side-colour">Colour</Label>
          <input
            id="side-colour"
            type="color"
            className="h-9 w-20 cursor-pointer rounded-md border border-input bg-card p-1"
            value={fill.colour}
            onChange={(event) => dispatch(editorActions.colourChanged(event.target.value))}
            onBlur={() => dispatch(editorActions.editFinished())}
          />
        </div>
      )}

      {fill.kind === 'picture' && (
        <>
          <div>
            <p className="mb-2 text-sm leading-none font-medium">Picture</p>
            <div className="grid grid-cols-4 gap-1.5">
              {pictures.map((picture) => (
                <button
                  key={picture.id}
                  type="button"
                  title={picture.name}
                  aria-label={`Use ${picture.name}`}
                  aria-pressed={picture.id === fill.pictureId}
                  onClick={() => dispatch(editorActions.sidePictureChosen(picture.id))}
                  className={cn(
                    'aspect-square overflow-hidden rounded-md border-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    picture.id === fill.pictureId ? 'border-primary' : 'border-transparent',
                  )}
                >
                  <img src={picture.url} crossOrigin="anonymous" alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
            <div className="mt-2">
              <PicturePicker
                onOpened={(picture) => {
                  dispatch(editorActions.pictureAdded(picture))
                  dispatch(editorActions.sidePictureChosen(picture.id))
                }}
              >
                {({ browse, isOpening }) => (
                  <Button type="button" variant="outline" className="h-9 w-full" onClick={browse} disabled={isOpening}>
                    <IconImage aria-hidden />
                    {isOpening ? 'Opening…' : 'Use another picture'}
                  </Button>
                )}
              </PicturePicker>
            </div>
            {isOutlined && object.outline.points.length > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">Switching pictures clears this outline.</p>
            )}
          </div>

          {!isOutlined && (
            <details className="group/fit">
              <summary className="flex h-9 cursor-pointer list-none items-center justify-between rounded-md text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                Move, scale or rotate
                <IconChevron aria-hidden className="size-4 transition-transform group-open/fit:rotate-180" />
              </summary>
              <div className="grid gap-4 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9"
                  onClick={() => dispatch(editorActions.adjustmentReset())}
                >
                  Reset fit
                </Button>
                <Button type="button" variant="outline" className="h-9" onClick={() => dispatch(editorActions.cornersTurned())}>
                  <IconRotate aria-hidden />
                  Turn 90°
                </Button>
                <SettingSlider
                  label="Scale"
                  min={10}
                  max={400}
                  value={percent(adjustment.scale)}
                  onChange={(value) => dispatch(editorActions.adjustmentChanged({ scale: value / 100 }))}
                />
                <SettingSlider
                  label="Picture width"
                  min={10}
                  max={400}
                  value={percent(adjustment.width)}
                  onChange={(value) => dispatch(editorActions.adjustmentChanged({ width: value / 100 }))}
                />
                <SettingSlider
                  label="Picture height"
                  min={10}
                  max={400}
                  value={percent(adjustment.height)}
                  onChange={(value) => dispatch(editorActions.adjustmentChanged({ height: value / 100 }))}
                />
                <SettingSlider
                  label="Move sideways"
                  min={-100}
                  max={100}
                  value={percent(adjustment.x)}
                  onChange={(value) => dispatch(editorActions.adjustmentChanged({ x: value / 100 }))}
                />
                <SettingSlider
                  label="Move up or down"
                  min={-100}
                  max={100}
                  value={percent(-adjustment.y) || 0}
                  onChange={(value) => dispatch(editorActions.adjustmentChanged({ y: -value / 100 }))}
                />
                <SettingSlider
                  label="Rotate"
                  min={-180}
                  max={180}
                  unit="°"
                  value={adjustment.rotation}
                  onChange={(rotation) => dispatch(editorActions.adjustmentChanged({ rotation }))}
                />
              </div>
            </details>
          )}
        </>
      )}
    </section>
  )
}
