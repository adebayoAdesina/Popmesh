import { useFormik } from 'formik'
import { useState } from 'react'
import { number, object, string } from 'yup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { sizeOf, type SceneObject, type Size } from '@core/scene'
import { editorActions, useAppDispatch } from '@/store'

const metres = () =>
  number()
    .typeError('Enter a number.')
    .required('Enter a size.')
    .min(0.001, 'Use at least 0.001 m.')
    .max(1000, 'Use 1000 m or less.')

const detailsSchema = object({
  name: string().trim().required('Give the object a name.').max(60, 'Use 60 characters or fewer.'),
  width: metres(),
  height: metres(),
  depth: metres(),
})

const toField = (value: number) => Number(value.toPrecision(4))
const dimensions = ['width', 'height', 'depth'] as const
const dimensionLabels = { width: 'Width', height: 'Height', depth: 'Depth' }

export function SizeForm({ object: edited, canResizeFront }: { object: SceneObject; canResizeFront: boolean }) {
  const dispatch = useAppDispatch()
  const [keepsProportions, setKeepsProportions] = useState(true)
  const size = sizeOf(edited)

  const form = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: edited.name,
      width: toField(size.width),
      height: toField(size.height),
      depth: toField(size.depth),
    },
    validationSchema: detailsSchema,
    onSubmit: (values, { setFieldValue }) => {
      const wanted = detailsSchema.cast(values)
      if (wanted.name !== edited.name) dispatch(editorActions.objectRenamed(wanted.name))
      else if (wanted.name !== values.name) void setFieldValue('name', wanted.name)

      const hasChanged = (side: keyof Size) => wanted[side] !== form.initialValues[side]
      if (!dimensions.some(hasChanged)) return
      // Fields show rounded numbers, so untouched sides keep their exact size.
      const next = { ...size }
      for (const side of dimensions) if (hasChanged(side)) next[side] = wanted[side]
      if (keepsProportions && hasChanged('width')) next.height = (size.height * next.width) / size.width
      else if (keepsProportions && hasChanged('height')) next.width = (size.width * next.height) / size.height
      dispatch(editorActions.sizeChanged(next))
    },
  })

  function resizeBy(factor: number) {
    dispatch(
      editorActions.sizeChanged({
        width: size.width * factor,
        height: size.height * factor,
        depth: size.depth * factor,
      }),
    )
  }

  const problems = (['name', ...dimensions] as const).filter((field) => form.touched[field] && form.errors[field])
  const longest = Math.max(size.width, size.height, size.depth)
  const shortest = Math.min(size.width, size.height, size.depth)

  return (
    <form id="object-size"
      noValidate
      className="grid gap-4"
      onSubmit={form.handleSubmit}
      onBlur={() => void form.submitForm()}
    >
      <div className="grid gap-2">
        <Label htmlFor="object-name">Name</Label>
        <Input
          id="object-name"
          className="h-9"
          aria-invalid={problems.includes('name')}
          aria-describedby="details-problem"
          {...form.getFieldProps('name')}
        />
      </div>
      <fieldset>
        <legend className="mb-2 text-sm leading-none font-medium">Size in metres</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {dimensions.map((side) => (
            <div key={side} className="grid gap-1.5">
              <Label htmlFor={`object-${side}`} className="text-xs font-normal text-muted-foreground">
                {dimensionLabels[side]}
              </Label>
              <Input
                id={`object-${side}`}
                type="number"
                step="any"
                min={0.001}
                max={1000}
                className="h-9 tabular-nums"
                disabled={side !== 'depth' && !canResizeFront}
                aria-invalid={problems.includes(side)}
                aria-describedby="details-problem"
                {...form.getFieldProps(side)}
              />
            </div>
          ))}
        </div>
      </fieldset>
      {problems.length > 0 && (
        <p id="details-problem" role="alert" className="text-sm text-destructive">
          {form.errors[problems[0]]}
        </p>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={keepsProportions}
          onChange={(event) => setKeepsProportions(event.target.checked)}
        />
        Change width and height together
      </label>
      <div className="grid grid-cols-2 gap-1.5">
        <Button type="button" variant="outline" className="h-9" disabled={shortest / 1.1 < 0.001} onClick={() => resizeBy(1 / 1.1)}>
          Scale down 10%
        </Button>
        <Button type="button" variant="outline" className="h-9" disabled={longest * 1.1 > 1000} onClick={() => resizeBy(1.1)}>
          Scale up 10%
        </Button>
      </div>
      <button type="submit" className="hidden" />
    </form>
  )
}
