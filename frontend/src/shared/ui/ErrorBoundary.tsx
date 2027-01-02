import { Component } from 'react'
import type { ReactNode } from 'react'
import BrandLogo from './BrandLogo'
import Button from './Button'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-page px-4 py-12">
          <div className="w-full max-w-md rounded-xl border border-border-decorative bg-surface p-8 shadow-sm">
            <BrandLogo />
            <h1 className="mt-6 text-2xl font-semibold text-ink">Something went wrong</h1>
            <p className="mt-3 text-base text-ink-secondary">
              We could not display this page right now. You can reload the page or return to sign in.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button onClick={() => window.location.reload()}>Reload page</Button>
              <Button variant="secondary" onClick={() => window.location.assign('/login')}>
                Back to Login
              </Button>
            </div>
          </div>
        </main>
      )
    }

    return this.props.children
  }
}
