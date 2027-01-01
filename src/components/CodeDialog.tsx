import { Dialog } from '@base-ui/react/dialog'
import { picturesUsedBy, type SceneObject } from '@core/scene'
import { useFormik } from 'formik'
import { useRef, useState } from 'react'
import { object as shapeOf, ValidationError } from 'yup'
import IconCheck from '~icons/lucide/check'
import IconCode from '~icons/lucide/code'
import IconCopy from '~icons/lucide/copy'
import IconClose from '~icons/lucide/x'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { loadLink, pictureLink, type Picture } from '@/lib/picture'
import { IS_PACKAGE_PUBLISHED } from '@/lib/site'
import { sourceOf, toSnippet } from '@/lib/snippet'
import { editorActions, useAppDispatch, useEditor } from '@/store'

const INSTALL_COMMAND = 'npm install popmesh three'

export function CodeDialog({ object, disabled }: { object: SceneObject; disabled: boolean }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        disabled={disabled}
        render={
          <Button variant="outline" className="h-9">
            <IconCode aria-hidden />
            Get code
          </Button>
        }
      />
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-primary-deep/50" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100svh-2rem)] w-[min(44rem,calc(100vw-2rem))] -translate-1/2 flex-col rounded-lg border bg-card shadow-md outline-none">
          <div className="flex items-start justify-between gap-4 border-b p-4">
            <div>
              <Dialog.Title className="text-lg font-semibold">Use {object.name} in your React app</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                Install the package, then paste the component into your project.
              </Dialog.Description>
            </div>
            <Dialog.Close render={<Button variant="ghost" size="icon-lg" aria-label="Close" />}>
              <IconClose aria-hidden />
            </Dialog.Close>
          </div>
          <CodeDetails object={object} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function CodeDetails({ object }: { object: SceneObject }) {
  const pictures = useEditor((state) => state.editor.pictures)
  const used = picturesUsedBy(object).map((id) => pictures.find((picture) => picture.id === id)!)
  const hasLocalPicture = used.some((picture) => !picture.link)

  return (
    <div className="grid min-w-0 gap-5 overflow-y-auto p-4">
      {!IS_PACKAGE_PUBLISHED && (
        <p className="rounded-md bg-muted p-3 text-sm">
          The popmesh package is not on npm yet. Until it is, build it from this project; the README explains how.
        </p>
      )}
      {used.length > 0 && (
        <section aria-label="Pictures" className="grid gap-3">
          <div>
            <h3 className="text-sm font-medium">Pictures</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasLocalPicture
                ? 'Your app needs its own copy. Put each file in its public folder, or paste a link to it online.'
                : 'These load from their links.'}
            </p>
          </div>
          {used.map((picture) => (
            <LinkField key={picture.id} picture={picture} />
          ))}
        </section>
      )}
      <CodeBlock label="Install" code={INSTALL_COMMAND} />
      <CodeBlock label="Component" code={toSnippet(object, pictures)} />
    </div>
  )
}

function LinkField({ picture }: { picture: Picture }) {
  const dispatch = useAppDispatch()
  const id = `link-${picture.id}`
  const form = useFormik({
    enableReinitialize: true,
    initialValues: { link: picture.link ?? '' },
    validateOnBlur: false,
    validateOnChange: false,
    validationSchema: shapeOf({ link: pictureLink.notRequired().transform((value: string) => value || undefined) }),
    onSubmit: async ({ link }, { setFieldError, setStatus }) => {
      const wanted = link.trim()
      setStatus(undefined)
      if (wanted === (picture.link ?? '')) return
      try {
        if (wanted) {
          const { naturalWidth, naturalHeight } = await loadLink(wanted)
          const difference = naturalWidth / naturalHeight / (picture.width / picture.height)
          if (Math.abs(difference - 1) > 0.02) {
            throw new ValidationError(
              'This picture has a different shape from the one you marked, so the areas would not line up.',
            )
          }
          setStatus('This link works.')
        }
        dispatch(editorActions.pictureLinked({ id: picture.id, link: wanted || undefined }))
      } catch (error) {
        if (!(error instanceof ValidationError)) throw error
        setFieldError('link', error.message)
      }
    },
  })

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit}
      onBlur={() => void form.submitForm()}
      className="flex items-start gap-3"
    >
      <img
        src={picture.url}
        crossOrigin="anonymous"
        alt=""
        className="size-14 shrink-0 rounded-md border object-cover"
      />
      <div className="grid min-w-0 flex-1 gap-1.5">
        <Label htmlFor={id} className="truncate">
          {picture.fileName}
        </Label>
        <Input
          id={id}
          type="url"
          className="h-9"
          placeholder={`https://… or leave empty to use ${sourceOf({ ...picture, link: undefined })}`}
          aria-invalid={Boolean(form.errors.link)}
          aria-describedby={`${id}-message`}
          {...form.getFieldProps('link')}
        />
        <p
          id={`${id}-message`}
          role="status"
          className={`text-xs ${form.errors.link ? 'text-destructive' : 'text-muted-foreground'}`}
        >
          {form.isSubmitting ? 'Checking the link…' : (form.errors.link ?? form.status)}
        </p>
      </div>
    </form>
  )
}

function CodeBlock({ label, code }: { label: string; code: string }) {
  const block = useRef<HTMLPreElement>(null)
  const [copied, setCopied] = useState<{ code: string; isManual: boolean } | null>(null)
  const isCopied = copied?.code === code

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied({ code, isManual: false })
    } catch {
      // Browsers block the clipboard on plain http addresses, so leave the text ready to copy by hand.
      getSelection()?.selectAllChildren(block.current!)
      setCopied({ code, isManual: true })
    }
  }

  return (
    <section aria-label={label} className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium">{label}</h3>
        <div className="flex items-center gap-3">
          <span role="status" className="text-xs text-muted-foreground">
            {isCopied && (copied.isManual ? 'Selected. Press Ctrl+C to copy.' : 'Copied.')}
          </span>
          <Button variant="outline" className="h-9" aria-label={`Copy ${label.toLowerCase()} code`} onClick={copy}>
            {isCopied && !copied.isManual ? <IconCheck aria-hidden /> : <IconCopy aria-hidden />}
            Copy
          </Button>
        </div>
      </div>
      <pre
        ref={block}
        tabIndex={0}
        className="overflow-x-auto rounded-md bg-primary-deep p-3 font-mono text-xs leading-relaxed text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {code}
      </pre>
    </section>
  )
}
