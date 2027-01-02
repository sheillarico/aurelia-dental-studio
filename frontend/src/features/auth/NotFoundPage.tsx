import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import AuthCardLayout from '../../shared/layouts/AuthCardLayout'

export default function NotFoundPage() {
  return (
    <AuthCardLayout
      title="Page not found"
      description="The page you are looking for does not exist or may have moved."
      maxWidth="lg"
      showBackToLogin
    >
      <p className="text-base text-ink-secondary">
        Use one of the links below to return to login or review our clinic policies.
      </p>
      <div className="mt-6 flex flex-wrap gap-4">
        <Button asChild>
          <Link to="/login">Go to Login</Link>
        </Button>
        <Link
          to="/privacy-policy"
          className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-primary hover:underline"
        >
          Privacy Policy
        </Link>
        <Link
          to="/terms-of-service"
          className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-primary hover:underline"
        >
          Terms of Service
        </Link>
      </div>
    </AuthCardLayout>
  )
}
