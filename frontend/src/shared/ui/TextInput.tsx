import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import type { InputHTMLAttributes } from 'react'

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  error?: string
  hint?: string
}

export default function TextInput({
  id,
  label,
  error,
  hint,
  required,
  className = '',
  'aria-describedby': ariaDescribedBy,
  ...rest
}: TextInputProps) {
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
      <Label htmlFor={id} className="gap-0">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-1 text-error">
            *
          </span>
        ) : null}
      </Label>
      <Input
        id={id}
        required={required}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy || undefined}
        className={cn('mt-2', className)}
        {...rest}
      />
      {error ? (
        <p id={errorId} className="mt-2 text-sm font-medium text-error">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="mt-2 text-sm text-ink-secondary">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
