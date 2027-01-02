import { useState } from 'react'
import type { InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface FloatingLabelInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'placeholder'> {
  id: string
  label: string
  error?: string
  hint?: string
  revealable?: boolean
}

/**
 * Facebook-style field: the label rests inside the input as its placeholder,
 * the field highlights on hover, and the label shrinks and rises on focus or
 * once a value is present. Uses :placeholder-shown so autofill also floats it.
 */
export default function FloatingLabelInput({
  id,
  label,
  error,
  hint,
  revealable = false,
  required,
  className = '',
  'aria-describedby': ariaDescribedBy,
  ...rest
}: FloatingLabelInputProps) {
  const [visible, setVisible] = useState(false)
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const describedBy = [
    error ? errorId : null,
    hint ? hintId : null,
    ariaDescribedBy || null,
  ]
    .filter((part): part is string => Boolean(part))
    .join(' ')

  return (
    <div>
      <div className="relative">
        <Input
          {...rest}
          id={id}
          type={revealable ? (visible ? 'text' : 'password') : rest.type}
          required={required}
          placeholder=" "
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy || undefined}
          className={cn(
            'peer h-12 max-h-12 pb-0.5 pt-5 text-base',
            'hover:border-primary hover:bg-primary-soft/60',
            'focus:border-primary focus:bg-surface',
            'aria-invalid:hover:border-error aria-invalid:focus:border-error',
            revealable && 'pr-14',
            className,
          )}
        />
        <Label
          htmlFor={id}
          className={cn(
            'pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2',
            'text-base font-normal leading-none text-ink-secondary',
            'transition-all duration-200 ease-out',
            'peer-hover:text-primary',
            'peer-focus:top-1 peer-focus:translate-y-0 peer-focus:text-xs peer-focus:font-normal peer-focus:leading-tight peer-focus:text-primary',
            'peer-[:not(:placeholder-shown)]:top-1 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:font-normal peer-[:not(:placeholder-shown)]:leading-tight',
            error && 'peer-focus:text-error',
          )}
        >
          {label}
        </Label>
        {revealable ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-pressed={visible}
            aria-controls={id}
            aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            disabled={rest.disabled}
            onClick={() => setVisible((current) => !current)}
            className="absolute right-1 top-1/2 -translate-y-1/2 px-0 text-primary hover:bg-border-decorative/60"
          >
            {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </Button>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-error">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="mt-1.5 text-sm text-ink-secondary">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
