import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Button as ShadcnButton } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { ApiError } from '../../shared/api/client'
import AuthCardLayout from '../../shared/layouts/AuthCardLayout'
import Alert from '../../shared/ui/Alert'
import Button from '../../shared/ui/Button'
import FullPageLoader from '../../shared/ui/FullPageLoader'
import { AppleIcon, FacebookIcon, GoogleIcon } from '../../shared/ui/SocialIcons'
import TextInput from '../../shared/ui/TextInput'
import {
  cancelOnboardingRequest,
  fetchOnboardingRequest,
  socialRedirectUrl,
} from './api'
import { homePathForRole, resolveRedirectForRole } from './rbac'
import type { OnboardingPrefill, SocialProvider } from './types'
import { useAuth } from './useAuth'

interface OnboardingFieldErrors {
  name?: string
  email?: string
  privacy_notice_accepted?: string
}

interface LoadError {
  code: string
  message: string
  redirectTo: string | null
}

function knownProvider(raw: string): { label: string; slug: SocialProvider | null } {
  switch (raw.toLowerCase()) {
    case 'google':
      return { label: 'Google', slug: 'google' }
    case 'facebook':
      return { label: 'Facebook', slug: 'facebook' }
    case 'apple':
      return { label: 'Apple', slug: 'apple' }
    default:
      return { label: 'your social account', slug: null }
  }
}

export default function OnboardingPage() {
  const { user, status, completeOnboarding } = useAuth()
  const navigate = useNavigate()

  const [prefill, setPrefill] = useState<OnboardingPrefill | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [privacyAccepted, setPrivacyAccepted] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<OnboardingFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<LoadError | null>(null)
  const [isLoadingPrefill, setIsLoadingPrefill] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [retryingProvider, setRetryingProvider] = useState<SocialProvider | null>(null)

  useEffect(() => {
    if (status !== 'unauthenticated') {
      return
    }

    let active = true
    fetchOnboardingRequest()
      .then((data) => {
        if (!active) return
        setPrefill(data.onboarding)
        setName(data.onboarding.name)
        setEmail(data.onboarding.email ?? '')
        setLoadError(null)
        setIsLoadingPrefill(false)
      })
      .catch((error: unknown) => {
        if (!active) return
        if (error instanceof ApiError) {
          setLoadError({
            code: error.code,
            message: error.message,
            redirectTo: error.redirectTo,
          })
        } else {
          setLoadError({
            code: 'network_error',
            message: 'We could not load your sign-up session. Please check your connection.',
            redirectTo: null,
          })
        }
        setIsLoadingPrefill(false)
      })

    return () => {
      active = false
    }
  }, [status])

  if (status === 'loading' || (isLoadingPrefill && status === 'unauthenticated' && !loadError)) {
    return (
      <div className="min-h-screen bg-page">
        <FullPageLoader message="Preparing your patient sign-up…" />
      </div>
    )
  }

  if (status === 'authenticated' && user) {
    return <Navigate to={homePathForRole(user.role)} replace />
  }

  if (loadError?.code === 'already_authenticated' && loadError.redirectTo) {
    return <Navigate to={loadError.redirectTo} replace />
  }

  // Expired, cancelled, or missing pending social session — never accept identity from URL params.
  if (loadError || !prefill) {
    const expired = !loadError || loadError.code === 'onboarding_session_expired'

    return (
      <AuthCardLayout
        title="Complete your patient sign-up"
        description="Your social account is not linked to an AURELIA patient account yet. Start below to create one."
        maxWidth="lg"
      >
        <Alert variant={expired ? 'info' : 'warning'} title={expired ? 'Start a fresh sign-up session' : 'Sign-up could not be loaded'}>
          {expired
            ? 'There is no active social sign-up session in this browser. For your security, new patient accounts are only created after completing sign-in with Google, Facebook, or Apple.'
            : loadError?.message}
        </Alert>

        <div role="group" aria-label="Start social sign-up" className="mt-6 space-y-3">
          {(
            [
              { slug: 'google', label: 'Continue with Google', Icon: GoogleIcon },
              { slug: 'facebook', label: 'Continue with Facebook', Icon: FacebookIcon },
              { slug: 'apple', label: 'Continue with Apple', Icon: AppleIcon },
            ] as const
          ).map(({ slug, label, Icon }) => (
            <ShadcnButton
              key={slug}
              type="button"
              variant="outline"
              disabled={retryingProvider !== null}
              onClick={() => {
                setRetryingProvider(slug)
                window.location.assign(socialRedirectUrl(slug))
              }}
              className="min-h-12 w-full text-base"
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span>{retryingProvider === slug ? 'Connecting…' : label}</span>
            </ShadcnButton>
          ))}
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/login"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
          >
            Back to Login
          </Link>
        </div>
      </AuthCardLayout>
    )
  }

  const providerInfo = knownProvider(prefill.provider)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const nextErrors: OnboardingFieldErrors = {}
    if (!name.trim()) {
      nextErrors.name = 'Please enter your full name.'
    }
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      nextErrors.email = 'Please enter an email address.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.'
    }
    if (!privacyAccepted) {
      nextErrors.privacy_notice_accepted = 'You must accept the privacy notice to create an account.'
    }

    if (nextErrors.name || nextErrors.email || nextErrors.privacy_notice_accepted) {
      setFieldErrors(nextErrors)
      setFormError(null)
      const firstId = nextErrors.name
        ? 'onboarding-name'
        : nextErrors.email
          ? 'onboarding-email'
          : 'onboarding-privacy'
      document.getElementById(firstId)?.focus()
      return
    }

    setFieldErrors({})
    setFormError(null)
    setIsSubmitting(true)

    try {
      const result = await completeOnboarding({
        name: name.trim(),
        email: trimmedEmail,
        privacy_notice_accepted: true,
      })
      navigate(resolveRedirectForRole(result.redirect_to, result.user.role), { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'onboarding_session_expired') {
          setLoadError({
            code: error.code,
            message: error.message,
            redirectTo: null,
          })
          setPrefill(null)
          return
        }
        if (error.code === 'already_authenticated' && error.redirectTo) {
          navigate(error.redirectTo, { replace: true })
          return
        }
        if (error.code === 'validation_failed') {
          const privacyMessage = error.fieldErrors.privacy_notice_accepted?.[0]
          setFieldErrors({
            name: error.fieldErrors.name?.[0],
            email: error.fieldErrors.email?.[0],
            privacy_notice_accepted: privacyMessage,
          })
          if (!error.fieldErrors.name?.[0] && !error.fieldErrors.email?.[0] && !privacyMessage) {
            setFormError(error.message)
          }
        } else {
          setFormError(error.message)
        }
      } else {
        setFormError('We could not create your account right now. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = async () => {
    if (isCancelling || isSubmitting) return
    setIsCancelling(true)
    try {
      await cancelOnboardingRequest()
    } catch {
      // Even if the network dropped, return to login; session expires server-side.
    } finally {
      navigate('/login', { replace: true })
    }
  }

  return (
    <AuthCardLayout
      title="Complete Your Patient Account"
      description="Review your details and accept the privacy notice to finish creating your AURELIA patient account."
      maxWidth="lg"
    >
      <div className="mb-6 flex items-center gap-3 rounded-xl border border-border-decorative bg-brand-panel px-4 py-3">
        {providerInfo.slug === 'google' ? (
          <GoogleIcon className="h-6 w-6 shrink-0" />
        ) : providerInfo.slug === 'facebook' ? (
          <FacebookIcon className="h-6 w-6 shrink-0" />
        ) : providerInfo.slug === 'apple' ? (
          <AppleIcon className="h-6 w-6 shrink-0" />
        ) : null}
        <div className="text-sm">
          <p className="font-semibold text-ink">Continuing with {providerInfo.label}</p>
          <p className="text-ink-secondary">Social sign-in creates patient accounts only.</p>
        </div>
      </div>

      {formError ? (
        <Alert variant="error" className="mb-6" id="onboarding-error">
          {formError}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <TextInput
          id="onboarding-name"
          label="Full name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }))
          }}
          error={fieldErrors.name}
          required
          disabled={isSubmitting}
        />

        <TextInput
          id="onboarding-email"
          label="Email address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }))
          }}
          error={fieldErrors.email}
          hint={
            prefill.email
              ? 'We will send a verification link to this address. Please verify it to keep your account secure.'
              : 'Your social provider did not share an email. Enter a valid email address — we will send a verification link to it.'
          }
          required
          disabled={isSubmitting}
        />

        <div className="rounded-xl border border-border-decorative bg-page p-4">
          <div className="flex items-start gap-3">
            <Checkbox
              id="onboarding-privacy"
              checked={privacyAccepted}
              onCheckedChange={(checked) => {
                setPrivacyAccepted(checked === true)
                if (fieldErrors.privacy_notice_accepted) {
                  setFieldErrors((prev) => ({ ...prev, privacy_notice_accepted: undefined }))
                }
              }}
              aria-invalid={fieldErrors.privacy_notice_accepted ? 'true' : 'false'}
              aria-describedby={
                fieldErrors.privacy_notice_accepted ? 'onboarding-privacy-error' : undefined
              }
              required
              disabled={isSubmitting}
              className="mt-1"
            />
            <div className="min-w-0 flex-1">
              <Label htmlFor="onboarding-privacy" className="cursor-pointer items-start">
                I have read and accept the privacy notice and consent to the processing of my personal
                information as described in the AURELIA Privacy Policy.
                <span aria-hidden="true" className="ml-1 text-error">
                  *
                </span>
              </Label>
              <Link
                to="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
              >
                Read Privacy Policy (opens in a new tab)
              </Link>
            </div>
          </div>
          {fieldErrors.privacy_notice_accepted ? (
            <p id="onboarding-privacy-error" className="mt-2 text-sm font-medium text-error">
              {fieldErrors.privacy_notice_accepted}
            </p>
          ) : null}
        </div>

        <p className="text-sm text-ink-secondary">
          This account signs in with {providerInfo.label} and starts without a password. If you later
          want to sign in with a password too, use Forgot Password to set one. You will need to verify
          your email address.
        </p>

        <div className="space-y-3 pt-1">
          <Button
            type="submit"
            fullWidth
            isLoading={isSubmitting}
            loadingLabel="Creating account…"
            disabled={isCancelling}
            className="min-h-12"
          >
            Create Patient Account
          </Button>
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={handleCancel}
            isLoading={isCancelling}
            loadingLabel="Cancelling…"
            disabled={isSubmitting}
            className="min-h-12"
          >
            Cancel
          </Button>
        </div>
      </form>
    </AuthCardLayout>
  )
}
