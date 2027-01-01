import { useFormik } from 'formik'
import { useId } from 'react'
import { object, ValidationError } from 'yup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { openPictureLink, pictureLink, type Picture } from '@/lib/picture'

export function PictureLinkForm({ onOpened }: { onOpened: (picture: Picture) => void }) {
  const id = useId()
  const form = useFormik({
    initialValues: { link: '' },
    validationSchema: object({ link: pictureLink }),
    validateOnBlur: false,
    validateOnChange: false,
    onSubmit: async ({ link }, { resetForm, setFieldError }) => {
      try {
        onOpened(await openPictureLink(link))
        resetForm()
      } catch (error) {
        if (!(error instanceof ValidationError)) throw error
        setFieldError('link', error.message)
      }
    },
  })

  return (
    <form onSubmit={form.handleSubmit} noValidate className="mt-2">
      <div className="flex gap-1.5">
        <Input
          type="url"
          aria-label="Picture link"
          placeholder="Or paste a picture link"
          className="h-9 bg-card"
          aria-invalid={Boolean(form.errors.link)}
          aria-describedby={form.errors.link ? id : undefined}
          {...form.getFieldProps('link')}
        />
        <Button type="submit" variant="outline" className="h-9" disabled={form.isSubmitting}>
          {form.isSubmitting ? 'Opening…' : 'Open'}
        </Button>
      </div>
      {form.errors.link && (
        <p id={id} role="alert" className="mt-2 text-sm text-destructive">
          {form.errors.link}
        </p>
      )}
    </form>
  )
}
