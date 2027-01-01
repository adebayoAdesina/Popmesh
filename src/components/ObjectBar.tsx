import IconPlus from '~icons/lucide/plus'
import IconTrash from '~icons/lucide/trash-2'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { editorActions, useAppDispatch, useEditor } from '@/store'

export function ObjectBar() {
  const { objects, selectedId } = useEditor((state) => state.editor)
  const dispatch = useAppDispatch()
  const selected = objects.find((object) => object.id === selectedId)!

  return (
    <nav aria-label="Objects" className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1">
      {objects.map((object) => (
        <button
          key={object.id}
          type="button"
          aria-pressed={object.id === selectedId}
          onClick={() => dispatch(editorActions.objectSelected(object.id))}
          className={cn(
            'h-9 max-w-44 shrink-0 truncate rounded-md px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
            object.id === selectedId ? 'bg-accent font-medium text-accent-foreground' : 'hover:bg-muted',
          )}
        >
          {object.name}
        </button>
      ))}
      <Button variant="ghost" className="h-9" onClick={() => dispatch(editorActions.objectAdded())}>
        <IconPlus aria-hidden />
        Add object
      </Button>
      {objects.length > 1 && (
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={`Delete ${selected.name}`}
          title={`Delete ${selected.name}`}
          onClick={() => dispatch(editorActions.objectRemoved())}
        >
          <IconTrash aria-hidden />
        </Button>
      )}
    </nav>
  )
}
