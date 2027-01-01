import { useId } from 'react'
import { cn } from '@/lib/utils'

type Props<Value extends string> = {
  label: string
  options: { value: Value; label: string; hasProblem?: boolean; disabled?: boolean }[]
  value: Value
  onChange: (value: Value) => void
  className?: string
}

export function Choices<Value extends string>({ label, options, value, onChange, className }: Props<Value>) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-2 text-sm leading-none font-medium">{label}</legend>
      <div className={cn('grid grid-cols-3 gap-1.5', className)}>
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex min-h-9 cursor-pointer items-center justify-center rounded-md border border-input px-2 py-1 text-center text-sm transition-colors hover:bg-muted',
              'has-checked:border-primary has-checked:bg-accent has-checked:font-medium has-checked:text-accent-foreground',
              'has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50',
              option.hasProblem && 'border-destructive text-destructive',
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={option.value}
              checked={option.value === value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
            />
            {option.label}
            {option.hasProblem && <span className="sr-only"> needs attention</span>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
