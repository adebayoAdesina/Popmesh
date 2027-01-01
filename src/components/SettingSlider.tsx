import { Slider } from '@/components/ui/slider'
import { editorActions, useAppDispatch } from '@/store'

type Props = {
  label: string
  min: number
  max: number
  step?: number
  value: number
  unit?: string
  hint?: string
  onChange: (value: number) => void
}

export function SettingSlider({ label, min, max, step = 1, value, unit = '%', hint, onChange }: Props) {
  const dispatch = useAppDispatch()
  return (
    <div className="grid gap-2.5">
      <div className="flex justify-between text-sm leading-none">
        <span>{label}</span>
        <span className="tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <Slider
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={(next) => onChange(Array.isArray(next) ? next[0] : next)}
        onValueCommitted={() => dispatch(editorActions.editFinished())}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
