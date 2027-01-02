import { LoaderCircle } from 'lucide-react'
import { Button as ShadcnButton } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'destructive' | 'link'
  textSize?: 'sm' | 'base'
  isLoading?: boolean
  loadingLabel?: string
  fullWidth?: boolean
  children: ReactNode
}

const VARIANT_MAP = {
  primary: 'default',
  secondary: 'secondary',
  ghost: 'ghost',
  outline: 'outline',
  destructive: 'destructive',
  link: 'link',
} as const

export default function Button({
  variant = 'primary',
  textSize = 'base',
  isLoading = false,
  loadingLabel,
  fullWidth = false,
  disabled,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <ShadcnButton
      type={type}
      variant={VARIANT_MAP[variant]}
      size="default"
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(textSize === 'sm' ? 'text-sm' : 'text-base', fullWidth && 'w-full', className)}
      {...rest}
    >
      {isLoading ? (
        <>
          <LoaderCircle className="h-5 w-5 shrink-0 motion-safe:animate-spin" aria-hidden="true" />
          <span>{loadingLabel ?? 'Please wait…'}</span>
        </>
      ) : (
        children
      )}
    </ShadcnButton>
  )
}
