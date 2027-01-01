import { useState } from 'react'
import IconDownload from '~icons/lucide/download'
import { CodeDialog } from '@/components/CodeDialog'
import { Button } from '@/components/ui/button'
import { downloadAll, downloadGlb } from '@/lib/export'
import { objectProblem } from '@core/scene'
import type { Images } from '@core/texture'
import { selectObject, store, useEditor } from '@/store'

type Progress = { isBusy: boolean; isError?: boolean; message?: string }

export function DownloadButtons({ images }: { images: Images }) {
  const objects = useEditor((state) => state.editor.objects)
  const selected = useEditor(selectObject)!
  const [progress, setProgress] = useState<Progress>({ isBusy: false })
  const finished = objects.filter((object) => !objectProblem(object))
  const canDownload = finished.includes(selected)

  async function run(download: () => Promise<void>, doneMessage: string) {
    setProgress({ isBusy: true, message: 'Making the file…' })
    // Let the message paint, and let a field that just lost focus save, before the heavy work starts.
    await new Promise((resolve) => setTimeout(resolve, 50))
    try {
      if (document.querySelector('#object-size [aria-invalid="true"]')) throw new Error('Fix the highlighted field first.')
      await download()
      setProgress({ isBusy: false, message: doneMessage })
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Unknown error.'
      setProgress({ isBusy: false, isError: true, message: `Nothing was downloaded. ${reason}` })
    }
  }

  const unfinished = objects.length - finished.length

  return (
    <div className="grid gap-2 border-t bg-card p-4">
      <Button
        className="h-10 hover:bg-primary-hover"
        disabled={!canDownload || progress.isBusy}
        onClick={() => run(() => downloadGlb(selectObject(store.getState())!, images), 'GLB downloaded.')}
      >
        <IconDownload aria-hidden />
        Download GLB
      </Button>
      {objects.length > 1 && (
        <Button
          variant="outline"
          className="h-9"
          disabled={finished.length === 0 || progress.isBusy}
          onClick={() =>
            run(
              () => downloadAll(store.getState().editor.objects.filter((object) => !objectProblem(object)), images),
              unfinished ? `Downloaded ${finished.length}. Left out ${unfinished} unfinished.` : 'All objects downloaded.',
            )
          }
        >
          Download all as ZIP
        </Button>
      )}
      <CodeDialog object={selected} disabled={!canDownload} />
      <p role="status" className={`min-h-4 text-xs ${progress.isError ? 'text-destructive' : 'text-muted-foreground'}`}>
        {progress.message ?? (canDownload ? '' : 'Finish this object to download it.')}
      </p>
    </div>
  )
}
