import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { OutlineMenu, type MenuTarget } from '@/components/OutlineMenu'
import { closedPath, isCurve, lineCount, linePath, nearestShare, type HandleSide, type OutlinePoint } from '@core/curve'
import type { Point } from '@core/outline'
import type { Picture } from '@/lib/picture'
import { cn } from '@/lib/utils'
import { editorActions, useAppDispatch } from '@/store'

const arrowSteps: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
}

type Props = {
  picture: Picture
  /** An outline takes any number of points; corners are always four. */
  mode: 'outline' | 'corners'
  points: OutlinePoint[]
  isClosed: boolean
  hasProblem: boolean
  otherOutlines: OutlinePoint[][]
}

type Drag =
  | { type: 'point'; index: number }
  | { type: 'handle'; index: number; side: HandleSide }
  | { type: 'bend'; line: number; share: number }

export function AreaCanvas({ picture, mode, points, isClosed, hasProblem, otherOutlines }: Props) {
  const dispatch = useAppDispatch()
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null)
  const pressedPoint = useRef<number | null>(null)
  const [pointer, setPointer] = useState<Point | null>(null)
  const [pixel, setPixel] = useState(1)
  /** Handles show for the lines beside the last point touched, or for the last line touched. */
  const [active, setActive] = useState<{ type: 'point' | 'line'; index: number } | null>(null)
  const [menuTarget, setMenuTarget] = useState<MenuTarget | null>(null)

  const { width, height } = picture
  const margin = Math.max(width, height) * 0.03
  const isOutline = mode === 'outline'

  useEffect(() => {
    const element = svg.current!
    const observer = new ResizeObserver(() => setPixel(1 / (element.getScreenCTM()?.a || 1)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  function clampToPicture({ x, y }: Point) {
    return { x: Math.min(width, Math.max(0, x)), y: Math.min(height, Math.max(0, y)) }
  }

  function locate(event: MouseEvent) {
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())
    return clampToPicture({ x, y })
  }

  function movePoint(index: number, point: Point) {
    dispatch(isOutline ? editorActions.pointMoved({ index, point }) : editorActions.cornerMoved({ index, point }))
  }

  // Ctrl+click is a right-click on a Mac.
  const isMainPress = (event: PointerEvent) => event.button === 0 && !event.ctrlKey

  function moveHandleTo(index: number, side: HandleSide, target: Point) {
    const { x, y } = clampToPicture(target)
    dispatch(editorActions.handleMoved({ index, side, offset: { x: x - points[index].x, y: y - points[index].y } }))
  }

  function startDrag(event: PointerEvent, next: Drag) {
    drag.current = next
    svg.current!.setPointerCapture(event.pointerId)
  }

  function finishDrag() {
    if (!drag.current) return
    drag.current = null
    dispatch(editorActions.editFinished())
  }

  function addPoint(event: PointerEvent) {
    pressedPoint.current = null
    if (!isMainPress(event)) return
    setActive(null)
    if (isClosed) return
    dispatch(editorActions.pointAdded(locate(event)))
  }

  function pressPoint(event: PointerEvent, index: number) {
    if (!isMainPress(event)) return
    event.stopPropagation()
    if (!isClosed && index === 0 && points.length >= 3) {
      dispatch(editorActions.outlineClosed())
      return
    }
    pressedPoint.current = index
    setActive({ type: 'point', index })
    startDrag(event, { type: 'point', index })
  }

  function pressLine(event: PointerEvent, line: number) {
    if (!isMainPress(event) || !isClosed) return
    event.stopPropagation()
    pressedPoint.current = null
    if (isCurve(points, line)) {
      setActive({ type: 'line', index: line })
      startDrag(event, { type: 'bend', line, share: nearestShare(points, line, locate(event)) })
      return
    }
    dispatch(editorActions.pointInserted({ index: line + 1, point: locate(event) }))
    setActive({ type: 'point', index: line + 1 })
    startDrag(event, { type: 'point', index: line + 1 })
  }

  function pressHandle(event: PointerEvent, index: number, side: HandleSide) {
    if (!isMainPress(event)) return
    event.stopPropagation()
    pressedPoint.current = null
    startDrag(event, { type: 'handle', index, side })
  }

  function openMenu(event: MouseEvent, on: MenuTarget['on']) {
    event.preventDefault()
    event.stopPropagation()
    if (!isOutline || points.length === 0) return
    setPointer(null)
    const screen = { x: event.clientX, y: event.clientY }
    if (on.type === 'point') {
      // The keyboard's menu key does not always say where the point is.
      const { x, y } = new DOMPoint(points[on.index].x, points[on.index].y).matrixTransform(
        svg.current!.getScreenCTM()!,
      )
      Object.assign(screen, { x, y })
    }
    if (on.type !== 'outline') setActive(on)
    setMenuTarget({ screen, picture: locate(event), on })
  }

  // Dragging captures the pointer, so the browser sends double-clicks to the whole canvas, not the point.
  function removePressedPoint() {
    if (!isOutline || !isClosed || pressedPoint.current === null) return
    dispatch(editorActions.pointRemoved(pressedPoint.current))
    pressedPoint.current = null
    setActive(null)
  }

  function trackPointer(event: PointerEvent) {
    const point = locate(event)
    const current = drag.current
    if (current?.type === 'point') movePoint(current.index, point)
    else if (current?.type === 'handle') moveHandleTo(current.index, current.side, point)
    else if (current?.type === 'bend') {
      dispatch(editorActions.curveBent({ line: current.line, share: current.share, target: point }))
    } else if (!isClosed && !menuTarget) setPointer(point)
  }

  function editWithKeyboard(event: KeyboardEvent, index: number) {
    const step = arrowSteps[event.key]
    if (step) {
      event.preventDefault()
      const distance = pixel * (event.shiftKey ? 10 : 1)
      const { x, y } = points[index]
      movePoint(index, clampToPicture({ x: x + step.x * distance, y: y + step.y * distance }))
    } else if (isOutline && (event.key === 'Delete' || event.key === 'Backspace')) {
      event.preventDefault()
      dispatch(editorActions.pointRemoved(index))
      setActive(null)
    } else if (isOutline && event.key === 'Enter' && index === 0) {
      dispatch(editorActions.outlineClosed())
    }
  }

  function moveHandleWithKeyboard(event: KeyboardEvent, index: number, side: HandleSide, at: Point) {
    const step = arrowSteps[event.key]
    if (!step) return
    event.preventDefault()
    const distance = pixel * (event.shiftKey ? 10 : 1)
    moveHandleTo(index, side, { x: at.x + step.x * distance, y: at.y + step.y * distance })
  }

  function labelPoint(index: number, closesOutline: boolean) {
    if (!isOutline) return `Corner ${index + 1}, ${['top left', 'top right', 'bottom right', 'bottom left'][index]}`
    return closesOutline ? 'Point 1, press Enter to close the outline' : `Point ${index + 1}`
  }

  const lines = Array.from({ length: lineCount(points, isClosed) }, (_, line) => line)
  const isLineActive = (line: number) =>
    active?.type === 'line'
      ? active.index === line
      : active?.type === 'point' && (active.index === line || active.index === (line + 1) % points.length)
  const handles = lines
    .filter((line) => isOutline && isCurve(points, line) && isLineActive(line))
    .flatMap((line) => [
      { index: line, side: 'out' as const },
      { index: (line + 1) % points.length, side: 'in' as const },
    ])
    .map(({ index, side }) => {
      const point = points[index]
      const offset = point[side]!
      return { index, side, point, at: { x: point.x + offset.x, y: point.y + offset.y } }
    })
  const lineColour = hasProblem ? 'stroke-destructive' : 'stroke-ring'
  const last = points.at(-1)

  return (
    <>
      <svg
        ref={svg}
        data-testid="area-canvas"
        viewBox={`${-margin} ${-margin} ${width + margin * 2} ${height + margin * 2}`}
        className={cn('absolute inset-0 size-full touch-none select-none', !isClosed && 'cursor-crosshair')}
        onPointerDown={addPoint}
        onPointerMove={trackPointer}
        onContextMenu={(event) => openMenu(event, { type: 'outline' })}
        onDoubleClick={removePressedPoint}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerLeave={() => setPointer(null)}
      >
        <image href={picture.url} crossOrigin="anonymous" width={width} height={height} />
        {isClosed && (
          <path
            d={`M${-margin} ${-margin}h${width + margin * 2}v${height + margin * 2}h${-(width + margin * 2)}z ${closedPath(points)}`}
            fillRule="evenodd"
            className="pointer-events-none fill-primary-deep/50"
          />
        )}
        {otherOutlines.map((outline, i) => (
          <path
            key={i}
            d={closedPath(outline)}
            className="pointer-events-none fill-none stroke-card"
            strokeWidth={1.5 * pixel}
            strokeDasharray={`${5 * pixel} ${4 * pixel}`}
          />
        ))}
        {lines.map((line) => {
          const path = linePath(points, line)
          const cursor = !isClosed ? '' : isCurve(points, line) ? 'cursor-grab' : 'cursor-copy'
          return (
            <g
              key={line}
              data-line={line}
              className={cn('fill-none', isOutline ? cursor : 'pointer-events-none')}
              onPointerDown={(event) => pressLine(event, line)}
              onContextMenu={(event) => openMenu(event, { type: 'line', index: line })}
            >
              <path d={path} className="stroke-transparent" strokeWidth={14 * pixel} />
              <path d={path} className="stroke-primary-deep" strokeWidth={4 * pixel} />
              <path d={path} className={lineColour} strokeWidth={2 * pixel} />
            </g>
          )
        })}
        {!isClosed && last && pointer && (
          <line
            x1={last.x}
            y1={last.y}
            x2={pointer.x}
            y2={pointer.y}
            className="pointer-events-none stroke-ring"
            strokeWidth={2 * pixel}
            strokeDasharray={`${6 * pixel} ${4 * pixel}`}
          />
        )}
        {points.map((p, i) => {
          const closesOutline = !isClosed && i === 0 && points.length >= 3
          const radius = isOutline ? (closesOutline ? 8 : 5) : 10
          return (
            <g
              key={i}
              role="button"
              tabIndex={0}
              aria-label={labelPoint(i, closesOutline)}
              className={cn('group outline-none', closesOutline ? 'cursor-pointer' : 'cursor-move')}
              onPointerDown={(event) => pressPoint(event, i)}
              onFocus={() => setActive({ type: 'point', index: i })}
              onContextMenu={(event) => openMenu(event, { type: 'point', index: i })}
              onKeyDown={(event) => editWithKeyboard(event, i)}
              onKeyUp={() => dispatch(editorActions.editFinished())}
            >
              <circle cx={p.x} cy={p.y} r={Math.max(11, radius + 4) * pixel} className="fill-transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={radius * pixel}
                strokeWidth={2 * pixel}
                className={cn(
                  'stroke-primary-deep group-focus-visible:fill-ring',
                  closesOutline ? 'fill-ring' : 'fill-card',
                )}
              />
              {!isOutline && (
                <text
                  x={p.x}
                  y={p.y}
                  fontSize={12 * pixel}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="pointer-events-none fill-primary-deep font-semibold"
                >
                  {i + 1}
                </text>
              )}
            </g>
          )
        })}
        {handles.map(({ index, side, point, at }) => (
          <g
            key={`${index} ${side}`}
            role="button"
            tabIndex={0}
            aria-label={`Curve handle ${side === 'out' ? 'after' : 'before'} point ${index + 1}`}
            className="group cursor-move outline-none"
            onPointerDown={(event) => pressHandle(event, index, side)}
            onKeyDown={(event) => moveHandleWithKeyboard(event, index, side, at)}
            onKeyUp={() => dispatch(editorActions.editFinished())}
          >
            <line
              x1={point.x}
              y1={point.y}
              x2={at.x}
              y2={at.y}
              className="pointer-events-none stroke-card"
              strokeWidth={1.5 * pixel}
            />
            <circle cx={at.x} cy={at.y} r={11 * pixel} className="fill-transparent" />
            <rect
              x={at.x - 4.5 * pixel}
              y={at.y - 4.5 * pixel}
              width={9 * pixel}
              height={9 * pixel}
              strokeWidth={1.5 * pixel}
              className="fill-ring stroke-primary-deep group-focus-visible:fill-card"
            />
          </g>
        ))}
      </svg>
      {isOutline && (
        <OutlineMenu
          target={menuTarget}
          points={points}
          isClosed={isClosed}
          onClose={() => setMenuTarget(null)}
          onEdited={(line) => setActive(line === null ? null : { type: 'line', index: line })}
        />
      )}
    </>
  )
}
