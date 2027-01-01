import { useEffect, useRef, useState } from 'react'
import IconReset from '~icons/lucide/rotate-ccw'
import { Button } from '@/components/ui/button'
import type { SceneObject, SideName } from '@core/scene'
import { createStage, type Stage } from '@core/stage'
import type { Images } from '@core/texture'

const REBUILD_DELAY = 80

type Props = {
  objects: SceneObject[]
  images: Images
  selectedId: string
  side: SideName
  onRoundingReduced: (isReduced: boolean) => void
}

export function ModelPreview({ objects, images, selectedId, side, onRoundingReduced }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const stage = useRef<Stage | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    try {
      stage.current = createStage(container.current!)
    } catch {
      setProblem('The 3D preview needs WebGL, which this browser has turned off. You can still download the GLB.')
    }
    return () => {
      stage.current?.dispose()
      stage.current = null
    }
  }, [])

  useEffect(() => {
    const rebuild = setTimeout(() => {
      stage.current?.show(objects, images)
      onRoundingReduced(stage.current?.isRoundingReduced(selectedId) ?? false)
    }, REBUILD_DELAY)
    return () => clearTimeout(rebuild)
  }, [objects, images, selectedId, onRoundingReduced])

  useEffect(() => stage.current?.lookAt(side), [side])

  return (
    <div ref={container} className="absolute inset-0 touch-none" data-testid="model-preview">
      {problem ? (
        <p role="alert" className="absolute inset-0 grid place-content-center p-8 text-center text-sm text-muted-foreground">
          {problem}
        </p>
      ) : (
        <Button
          variant="outline"
          className="absolute right-3 bottom-3 z-10 h-9"
          onClick={() => stage.current?.frame()}
        >
          <IconReset aria-hidden />
          Reset view
        </Button>
      )}
    </div>
  )
}
