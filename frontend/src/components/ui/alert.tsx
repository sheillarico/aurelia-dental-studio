import * as React from 'react'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

const alertVariants = cva('rounded-xl border p-4 text-sm', {
  variants: {
    variant: {
      error: 'border-error-border border-l-4 border-l-error bg-error-soft',
      success: 'border-success-border border-l-4 border-l-success bg-success-soft',
      warning: 'border-warning-border border-l-4 border-l-warning bg-warning-soft',
      info: 'border-primary-border border-l-4 border-l-primary bg-primary-soft',
    },
  },
  defaultVariants: {
    variant: 'info',
  },
})

const ALERT_ICONS = {
  error: CircleAlert,
  warning: CircleAlert,
  success: CircleCheck,
  info: Info,
} as const

const ALERT_ICON_COLORS = {
  error: 'text-error',
  warning: 'text-warning',
  success: 'text-success',
  info: 'text-primary',
} as const

const ALERT_TITLE_COLORS = {
  error: 'text-error',
  warning: 'text-warning',
  success: 'text-success',
  info: 'text-primary',
} as const

function Alert({
  className,
  variant = 'info',
  children,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  const resolvedVariant = variant ?? 'info'
  const Icon = ALERT_ICONS[resolvedVariant]

  return (
    <div
      data-slot="alert"
      role={resolvedVariant === 'error' ? 'alert' : 'status'}
      className={cn(alertVariants({ variant: resolvedVariant }), className)}
      {...props}
    >
      <div className="flex items-start gap-3">
        <Icon
          className={cn('mt-0.5 h-5 w-5 shrink-0', ALERT_ICON_COLORS[resolvedVariant])}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  )
}

function AlertTitle({
  className,
  variant = 'info',
  ...props
}: React.ComponentProps<'p'> & VariantProps<typeof alertVariants>) {
  return (
    <p
      data-slot="alert-title"
      className={cn('mb-1 font-semibold', ALERT_TITLE_COLORS[variant ?? 'info'], className)}
      {...props}
    />
  )
}

function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="alert-description" className={cn('text-ink', className)} {...props} />
}

export { Alert, AlertTitle, AlertDescription }
