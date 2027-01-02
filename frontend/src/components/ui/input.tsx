import * as React from 'react'
import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'flex min-h-11 w-full rounded-lg border border-input bg-surface px-3.5 py-2.5 text-base text-ink shadow-xs',
        'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-ink',
        'placeholder:text-ink-secondary',
        'disabled:cursor-not-allowed disabled:bg-page disabled:opacity-80',
        'aria-invalid:border-error',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
