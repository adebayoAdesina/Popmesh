import { Menu } from '@base-ui/react/menu'
import { isCurve, type OutlinePoint } from '@core/curve'
import type { Point } from '@core/outline'
import { editorActions, useAppDispatch } from '@/store'

export type MenuTarget = {
  screen: Point
  picture: Point
  on: { type: 'line' | 'point'; index: number } | { type: 'outline' }
}

type Props = {
  target: MenuTarget | null
  points: OutlinePoint[]
  isClosed: boolean
  onClose: () => void
  onEdited: (line: number | null) => void
}

const itemClass =
  'flex h-9 cursor-default items-center rounded-sm px-2.5 outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50'

export function OutlineMenu({ target, points, isClosed, onClose, onEdited }: Props) {
  const dispatch = useAppDispatch()
  const on = target?.on
  const isLastOpenPoint = on?.type === 'point' && !isClosed && on.index === points.length - 1
  const isOpenEnd = on?.type === 'point' && !isClosed && (on.index === 0 || isLastOpenPoint)

  function convertLine(line: number, to: 'curve' | 'line') {
    dispatch(editorActions.lineConverted({ line, to }))
    onEdited(line)
  }

  return (
    <Menu.Root open={target !== null} onOpenChange={(isOpen) => !isOpen && onClose()} modal={false}>
      <Menu.Portal>
        <Menu.Positioner
          className="z-50 outline-none"
          side="bottom"
          align="start"
          sideOffset={4}
          anchor={target && { getBoundingClientRect: () => new DOMRect(target.screen.x, target.screen.y, 0, 0) }}
        >
          <Menu.Popup
            aria-label="Outline actions"
            className="min-w-52 rounded-md border bg-popover p-1 text-sm text-popover-foreground shadow-md outline-none"
            onContextMenu={(event) => event.preventDefault()}
          >
            {on?.type === 'line' && (
              <>
                <Menu.Item
                  className={itemClass}
                  disabled={isCurve(points, on.index)}
                  onClick={() => convertLine(on.index, 'curve')}
                >
                  Convert to curve
                </Menu.Item>
                <Menu.Item
                  className={itemClass}
                  disabled={!isCurve(points, on.index)}
                  onClick={() => convertLine(on.index, 'line')}
                >
                  Convert to line
                </Menu.Item>
                <Menu.Item
                  className={itemClass}
                  onClick={() => {
                    dispatch(editorActions.pointInserted({ index: on.index + 1, point: target!.picture }))
                    dispatch(editorActions.editFinished())
                    onEdited(on.index)
                  }}
                >
                  Add point here
                </Menu.Item>
                <Menu.Separator className="my-1 h-px bg-border" />
              </>
            )}
            {on?.type === 'point' && (
              <>
                {points[on.index]?.isSmooth ? (
                  <Menu.Item
                    className={itemClass}
                    onClick={() => dispatch(editorActions.pointStyled({ index: on.index, isSmooth: false }))}
                  >
                    Make corner
                  </Menu.Item>
                ) : (
                  <Menu.Item
                    className={itemClass}
                    disabled={isOpenEnd}
                    onClick={() => {
                      dispatch(editorActions.pointStyled({ index: on.index, isSmooth: true }))
                      onEdited(on.index)
                    }}
                  >
                    Make smooth
                  </Menu.Item>
                )}
                <Menu.Item
                  className={itemClass}
                  disabled={isLastOpenPoint}
                  onClick={() => convertLine(on.index, isCurve(points, on.index) ? 'line' : 'curve')}
                >
                  {isCurve(points, on.index) ? 'Straighten the next line' : 'Curve the next line'}
                </Menu.Item>
                <Menu.Item
                  className={itemClass}
                  onClick={() => {
                    dispatch(editorActions.pointRemoved(on.index))
                    onEdited(null)
                  }}
                >
                  Remove point
                </Menu.Item>
                <Menu.Separator className="my-1 h-px bg-border" />
              </>
            )}
            <Menu.Item
              className={itemClass}
              disabled={points.length < 3}
              onClick={() => {
                dispatch(editorActions.outlineConverted('curves'))
                onEdited(null)
              }}
            >
              Smooth whole outline
            </Menu.Item>
            <Menu.Item
              className={itemClass}
              disabled={!points.some((_, line) => isCurve(points, line))}
              onClick={() => {
                dispatch(editorActions.outlineConverted('lines'))
                onEdited(null)
              }}
            >
              Straighten whole outline
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
