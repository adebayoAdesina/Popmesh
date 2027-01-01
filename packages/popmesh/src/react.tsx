import { forwardRef, useEffect, useRef, useState, type HTMLAttributes } from 'react'
import { createViewer, type PopmeshConfig } from './index.js'

export type { PopmeshConfig, SideConfig, SideName, Size } from './index.js'

type ElementProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  keyof PopmeshConfig | 'children' | 'dangerouslySetInnerHTML' | 'onLoad' | 'onError'
>

/** Anything else, such as `id`, `className`, `style` or `onClick`, goes to the element around the model. */
export type PopmeshProps = PopmeshConfig &
  ElementProps & {
    /** Describes the model to people who cannot see it. */
    alt?: string
    /** Let the mouse wheel zoom. Off by default, so the page still scrolls. */
    zoom?: boolean
    /** Longest side of the texture in pixels. */
    textureSize?: number
    onLoad?: () => void
    onError?: (error: Error) => void
  }

export const Popmesh = forwardRef<HTMLDivElement, PopmeshProps>(function Popmesh(
  {
    alt = '3D model. Drag to rotate.',
    zoom = false,
    textureSize = 1024,
    onLoad,
    onError,
    shape,
    sides,
    outline,
    size,
    rounding,
    ...elementProps
  },
  ref,
) {
  const container = useRef<HTMLDivElement>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const callbacks = useRef({ onLoad, onError })
  useEffect(() => {
    callbacks.current = { onLoad, onError }
  })

  const viewer = useRef<ReturnType<typeof createViewer> | null>(null)
  // Props are usually written inline and so are new on every render. Their text says whether anything changed.
  const description = JSON.stringify({ shape, sides, outline, size, rounding })

  useEffect(() => {
    let isCurrent = true
    function report(error: unknown) {
      if (!isCurrent) return
      const reason = error instanceof Error ? error : new Error(String(error))
      setProblem(reason.message)
      callbacks.current.onError?.(reason)
    }
    setProblem(null)
    try {
      viewer.current ??= createViewer(container.current!, { label: alt, canZoom: zoom, textureSize })
      viewer.current.show(JSON.parse(description) as PopmeshConfig).then(() => {
        if (isCurrent) callbacks.current.onLoad?.()
      }, report)
    } catch (error) {
      report(error)
    }
    return () => {
      isCurrent = false
    }
  }, [description, alt, zoom, textureSize])

  useEffect(
    () => () => {
      viewer.current?.dispose()
      viewer.current = null
    },
    [alt, zoom, textureSize],
  )

  return (
    <div {...elementProps} ref={ref}>
      {/* The default size is set in here, so a class on the outer element can change it. */}
      <div ref={container} style={{ position: 'relative', width: '100%', height: '100%', aspectRatio: '1' }}>
        {/* Stops the model from shrinking to nothing in a flex row. */}
        <svg aria-hidden width={300} height={0} style={{ display: 'block', maxWidth: '100%' }} />
        {problem && (
          <p
            role="alert"
            style={{ position: 'absolute', inset: 0, margin: 0, padding: 16, zIndex: 1, overflow: 'auto' }}
          >
            {problem}
          </p>
        )}
      </div>
    </div>
  )
})
