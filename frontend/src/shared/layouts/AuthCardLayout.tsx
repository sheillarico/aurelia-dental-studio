import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import BrandLogo from '../ui/BrandLogo'

interface AuthCardLayoutProps {
  title: string
  description?: string
  children: ReactNode
  maxWidth?: 'md' | 'lg' | '3xl'
  showBackToLogin?: boolean
}

const MAX_WIDTH_CLASSES = {
  md: 'max-w-md',
  lg: 'max-w-lg',
  '3xl': 'max-w-3xl',
} as const

export default function AuthCardLayout({
  title,
  description,
  children,
  maxWidth = 'lg',
  showBackToLogin = false,
}: AuthCardLayoutProps) {
  return (
    <div className="min-h-screen bg-page px-4 py-8 sm:px-6 sm:py-12">
      <div className={`mx-auto w-full ${MAX_WIDTH_CLASSES[maxWidth]}`}>
        <div className="mb-6">
          <BrandLogo size="md" to="/login" />
        </div>
        <Card asChild>
          <main className="p-6 sm:p-8">
            <CardHeader>
              <CardTitle asChild>
                <h1>{title}</h1>
              </CardTitle>
              {description ? <CardDescription className="mt-3">{description}</CardDescription> : null}
            </CardHeader>
            <CardContent className={description ? 'mt-6' : 'mt-4'}>{children}</CardContent>
          </main>
        </Card>
        <footer className="mt-6 flex flex-wrap items-center justify-between gap-4 text-sm text-ink-secondary">
          <nav aria-label="Legal and account links" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link
              to="/terms-of-service"
              className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
            >
              Terms of Service
            </Link>
            <Link
              to="/privacy-policy"
              className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
            >
              Privacy Policy
            </Link>
            {showBackToLogin ? (
              <Link
                to="/login"
                className="inline-flex min-h-11 items-center font-medium text-primary hover:underline"
              >
                Back to Login
              </Link>
            ) : null}
          </nav>
          <p className="text-sm text-ink-secondary">AURELIA Dental Clinic</p>
        </footer>
      </div>
    </div>
  )
}
