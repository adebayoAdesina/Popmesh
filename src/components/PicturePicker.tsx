import { useRef, useState, type DragEvent, type ReactNode } from 'react'
import { ValidationError } from 'yup'
import { PictureLinkForm } from '@/components/PictureLinkForm'
import { openPicture, type Picture } from '@/lib/picture'
import { cn } from '@/lib/utils'

type Props = {
  onOpened: (picture: Picture) => void
  className?: string
  children: (picker: { browse: () => void; isOpening: boolean }) => ReactNode
}

export function PicturePicker({ onOpened, className, children }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [isOpening, setIsOpening] = useState(false)
  const [isDropTarget, setIsDropTarget] = useState(false)

  async function open(file: File | undefined) {
    if (!file) return
    setIsOpening(true)
    setProblem(null)
    try {
      onOpened(await openPicture(file))
    } catch (error) {
      if (!(error instanceof ValidationError)) throw error
      setProblem(error.message)
    } finally {
      setIsOpening(false)
    }
  }

  function dropPicture(event: DragEvent) {
    event.preventDefault()
    setIsDropTarget(false)
    void open(event.dataTransfer.files[0])
  }

  return (
    <div>
      <div
        className={cn(className, isDropTarget && 'border-primary bg-accent')}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDropTarget(true)
        }}
        onDragLeave={() => setIsDropTarget(false)}
        onDrop={dropPicture}
      >
        {children({ browse: () => fileInput.current?.click(), isOpening })}
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png"
          aria-label="Picture file"
          className="hidden"
          onChange={(event) => {
            void open(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
      {problem && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {problem}
        </p>
      )}
      <PictureLinkForm onOpened={onOpened} />
    </div>
  )
}
