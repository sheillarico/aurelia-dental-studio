import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ApiError } from '../../../shared/api/client'
import Alert from '../../../shared/ui/Alert'
import Button from '../../../shared/ui/Button'
import { resendVerificationRequest } from '../api'
import { useAuth } from '../useAuth'

export default function MyAppointmentsPage() {
  const { user, refreshUser } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const [justVerified] = useState(() => searchParams.get('verified') === '1')
  const [dismissedVerified, setDismissedVerified] = useState(false)
  const [resending, setResending] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // Refresh the profile from Laravel after a verified email redirect and clean the URL flag.
  useEffect(() => {
    if (searchParams.get('verified') !== '1') {
      return
    }
    refreshUser().catch(() => undefined)
    const next = new URLSearchParams(searchParams)
    next.delete('verified')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams, refreshUser])

  if (!user) {
    return null
  }

  const emailVerified = Boolean(user.email_verified_at) || justVerified

  const handleResend = async () => {
    if (resending) return
    setResending(true)
    setFeedback(null)
    try {
      const result = await resendVerificationRequest()
      setFeedback({ type: 'success', message: result.message })
      await refreshUser()
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error instanceof ApiError
            ? error.message
            : 'We could not send a verification email right now. Please try again.',
      })
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">My Appointments</h1>
        <p className="mt-2 text-base text-ink-secondary">
          Welcome back, {user.name}. Your patient account works across all AURELIA branches.
        </p>
      </div>

      {justVerified && !dismissedVerified ? (
        <Alert variant="success" title="Email address verified">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>Your email address has been verified successfully.</span>
            <Button variant="ghost" onClick={() => setDismissedVerified(true)}>
              Dismiss
            </Button>
          </div>
        </Alert>
      ) : null}

      {!emailVerified ? (
        <Alert variant="warning" title="Please verify your email address">
          <p>
            We need a verified email address for appointment confirmations and account security.
            Verification links are sent to <strong className="font-semibold">{user.email}</strong>.
          </p>
          <div className="mt-3">
            <Button
              variant="secondary"
              onClick={handleResend}
              isLoading={resending}
              loadingLabel="Sending…"
            >
              Resend verification email
            </Button>
          </div>
        </Alert>
      ) : null}

      {feedback ? (
        <Alert variant={feedback.type}>
          {feedback.message}
        </Alert>
      ) : null}

      <section className="rounded-xl border border-border-decorative bg-surface p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-ink">Upcoming and past appointments</h2>
        <div className="mt-4 rounded-xl border border-dashed border-border-input bg-page p-6 text-center">
          <p className="text-base font-semibold text-ink">Online booking is coming in a later stage</p>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-secondary">
            Your appointment booking, rescheduling, cancellation, and appointment history are not
            part of this login release yet, so no appointments are listed here. Your account and
            login security are active now.
          </p>
        </div>
      </section>

      <section aria-label="Account summary" className="rounded-xl border border-border-decorative bg-surface p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-ink">Account details</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-sm font-medium text-ink-secondary">Full name</dt>
            <dd className="mt-1 text-base text-ink">{user.name}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-ink-secondary">Email address</dt>
            <dd className="mt-1 text-base text-ink">{user.email}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-ink-secondary">Email status</dt>
            <dd className="mt-1">
              <span
                className={`inline-flex items-center rounded-lg px-3 py-1 text-sm font-semibold ${
                  emailVerified
                    ? 'bg-success-soft text-success'
                    : 'bg-warning-soft text-warning'
                }`}
              >
                {emailVerified ? 'Verified' : 'Not verified'}
              </span>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  )
}
