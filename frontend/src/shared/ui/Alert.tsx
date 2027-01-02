import type { ReactNode } from 'react'
import {
  Alert as ShadcnAlert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert'

interface AlertProps {
  variant?: 'error' | 'success' | 'info' | 'warning'
  title?: string
  children: ReactNode
  id?: string
  className?: string
}

export default function Alert({
  variant = 'info',
  title,
  children,
  id,
  className = '',
}: AlertProps) {
  return (
    <ShadcnAlert variant={variant} id={id} className={className}>
      {title ? <AlertTitle variant={variant}>{title}</AlertTitle> : null}
      <AlertDescription>{children}</AlertDescription>
    </ShadcnAlert>
  )
}
