import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, X } from 'lucide-react'
import { Button as ShadcnButton } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ApiError } from '../../shared/api/client'
import Alert from '../../shared/ui/Alert'
import BrandLogo from '../../shared/ui/BrandLogo'
import FormButton from '../../shared/ui/Button'
import { AppleIcon, FacebookIcon, GoogleIcon } from '../../shared/ui/SocialIcons'
import FloatingLabelInput from '../../shared/ui/FloatingLabelInput'
import { socialRedirectUrl } from './api'
import {
  resolvePostAuthTarget,
  sanitizeRedirectTarget,
} from './rbac'
import { describeSocialError } from './socialErrors'
import type { SocialProvider } from './types'
import { useAuth } from './useAuth'

interface BannerState {
  variant: 'error' | 'success' | 'info' | 'warning'
  title?: string
  message: string
}

interface FieldErrors {
  email?: string
  password?: string
}

const QUERY_BANNER_KEYS = ['social_error', 'provider', 'reset', 'verified', 'verification_error']

function readBannerFromParams(params: URLSearchParams): BannerState | null {
  const socialError = describeSocialError(params.get('social_error'), params.get('provider'))
  if (socialError) {
    return {
      variant: 'error',
      title: socialError.title,
      message: socialError.message,
    }
  }

  if (params.get('reset') === '1') {
    return {
      variant: 'success',
      title: 'Password reset complete',
      message: 'Your password has been reset. Please sign in with your new password.',
    }
  }

  if (params.get('verified') === '1') {
    return {
      variant: 'success',
      title: 'Email verified',
      message: 'Your email address has been verified. You can now sign in to your account.',
    }
  }

  if (params.get('verification_error') === '1') {
    return {
      variant: 'error',
      title: 'Verification link invalid or expired',
      message:
        'This email verification link is invalid or has expired. Log in below and use "Resend verification email" to receive a new link.',
    }
  }

  return null
}

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim()
  if (!trimmed) {
    return 'Please enter your email address.'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Please enter a valid email address.'
  }
  return undefined
}

export default function LoginPage() {
  const { user, status, signIn, sessionError } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [initialBanner] = useState<BannerState | null>(() => readBannerFromParams(searchParams))
  const [banner, setBanner] = useState<BannerState | null>(initialBanner)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pendingSocial, setPendingSocial] = useState<SocialProvider | null>(null)
  const [showTermsNotice, setShowTermsNotice] = useState(true)
  const [termsNoticeLeaving, setTermsNoticeLeaving] = useState(false)
  const socialTimerRef = useRef<number | null>(null)
  const noticeTimerRef = useRef<number | null>(null)

  const redirectQuery = searchParams.get('redirect')
  const locationState = location.state as { from?: unknown } | null
  const stateFrom = typeof locationState?.from === 'string' ? locationState.from : null
  const intendedTarget = redirectQuery ?? stateFrom

  // Remove one-time flash query params from the URL without touching unrelated params.
  useEffect(() => {
    const hasFlashParam = QUERY_BANNER_KEYS.some((key) => searchParams.has(key))
    if (!hasFlashParam) {
      return
    }
    const next = new URLSearchParams(searchParams)
    for (const key of QUERY_BANNER_KEYS) {
      next.delete(key)
    }
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  useEffect(() => {
    // Start fading at 5.5s and remove at 6s unless closed or clicked sooner.
    const fadeTimer = window.setTimeout(() => setTermsNoticeLeaving(true), 5500)
    const removeTimer = window.setTimeout(() => setShowTermsNotice(false), 6000)
    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(removeTimer)
      if (socialTimerRef.current !== null) {
        window.clearTimeout(socialTimerRef.current)
      }
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current)
      }
    }
  }, [])

  const dismissTermsNotice = () => {
    if (termsNoticeLeaving) return
    setTermsNoticeLeaving(true)
    noticeTimerRef.current = window.setTimeout(() => setShowTermsNotice(false), 500)
  }

  if (status === 'authenticated' && user) {
    return (
      <Navigate
        to={resolvePostAuthTarget(user, intendedTarget)}
        replace
      />
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const nextErrors: FieldErrors = {
      email: validateEmail(email),
      password: password ? undefined : 'Please enter your password.',
    }
    if (nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors)
      setBanner(null)
      const firstInvalidId = nextErrors.email ? 'login-email' : 'login-password'
      document.getElementById(firstInvalidId)?.focus()
      return
    }

    setFieldErrors({})
    setBanner(null)
    setIsSubmitting(true)

    try {
      const result = await signIn({
        email: email.trim(),
        password,
        remember,
      })
      const target = resolvePostAuthTarget(result.user, intendedTarget, result.redirect_to)
      navigate(target, { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'validation_failed') {
          const mapped: FieldErrors = {
            email: error.fieldErrors.email?.[0],
            password: error.fieldErrors.password?.[0],
          }
          setFieldErrors(mapped)
          if (!mapped.email && !mapped.password) {
            setBanner({ variant: 'error', message: error.message })
          }
        } else if (error.code === 'too_many_attempts' && error.retryAfter) {
          setBanner({
            variant: 'warning',
            title: 'Too many sign-in attempts',
            message: `For your security, sign-in is temporarily paused. Please try again in ${error.retryAfter} seconds.`,
          })
        } else {
          // Non-enumerating invalid_credentials and other safe server messages come straight from AuthFlowException.
          setBanner({
            variant: error.code === 'too_many_attempts' ? 'warning' : 'error',
            title: error.code === 'account_deactivated' ? 'Account deactivated' : undefined,
            message: error.message,
          })
        }
      } else {
        setBanner({
          variant: 'error',
          message: 'We could not complete sign-in right now. Please try again.',
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSocialClick = (provider: SocialProvider) => {
    if (isSubmitting || pendingSocial) {
      return
    }
    setPendingSocial(provider)
    const safeIntended = sanitizeRedirectTarget(intendedTarget)
    if (socialTimerRef.current !== null) {
      window.clearTimeout(socialTimerRef.current)
    }
    // Safety release in case the browser blocks or aborts navigation.
    socialTimerRef.current = window.setTimeout(() => {
      setPendingSocial(null)
      socialTimerRef.current = null
    }, 8000)
    window.location.assign(socialRedirectUrl(provider, safeIntended))
  }

  const socialDisabled = isSubmitting || pendingSocial !== null

  const handleBack = () => {
    const historyIndex = (window.history.state as { idx?: number } | null)?.idx
    if (typeof historyIndex === 'number' && historyIndex > 0) {
      navigate(-1)
    } else {
      navigate('/')
    }
  }

  return (
    <main className="flex h-dvh flex-col overflow-hidden lg:flex-row">
      {/* Branding panel — phone login group centered over the clinic photo */}
      <section
        aria-label="AURELIA Dental Clinic"
        className="relative flex h-60 shrink-0 items-center justify-center overflow-hidden border-b border-border-decorative bg-brand-panel sm:h-72 lg:h-full lg:w-1/2 lg:border-b-0 lg:border-r"
      >
        <img
          src="/images/login.png"
          alt="AURELIA Dental Clinic dentist caring for a patient"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-ink/50" />
        <div className="relative z-10 flex flex-col items-center gap-1.5 px-4 text-center sm:px-6 lg:gap-2 lg:px-8">
          <p className="text-sm font-semibold text-surface lg:text-lg">
            Logged in on your phone?
          </p>
          <div className="my-2 overflow-hidden rounded-xl bg-surface p-2 lg:my-3">
            <img
              src="/images/login-qr.svg"
              alt="QR code for login code XAXD-FGE-RSFR"
              className="h-24 w-24 shrink-0 sm:h-28 sm:w-28 lg:h-48 lg:w-48"
            />
          </div>
          <p className="max-w-xs text-xs text-surface/90 lg:text-sm">
            Scan the QR code with your phone’s camera and enter this code to log in.
          </p>
          <p className="text-sm font-bold tracking-widest text-primary-border lg:text-lg">
            XAXD-FGE-RSFR
          </p>
        </div>
      </section>

      {/* Form panel — scrolls internally when viewport is short */}
      <section
        aria-labelledby="login-heading"
        className="flex min-h-0 flex-1 items-start justify-center overflow-y-auto bg-surface px-4 py-1 sm:px-10 sm:py-2 lg:px-12 xl:px-16"
      >
        <div className="my-auto w-full max-w-md text-left">
          <div>
            <ShadcnButton
              type="button"
              variant="ghost"
              onClick={handleBack}
              className="mb-1 px-0 text-ink-secondary hover:bg-transparent hover:text-primary"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              Back
            </ShadcnButton>
          </div>
          <h1 id="login-heading" className="mb-5 mt-3 text-2xl font-semibold tracking-tight text-ink">
            Log into your Account
          </h1>

          <div className="mt-1 space-y-1">
            {sessionError ? (
              <Alert variant="info" title="Existing session could not be checked">
                {sessionError}
              </Alert>
            ) : null}
            {banner ? (
              <Alert variant={banner.variant} title={banner.title} id="login-banner">
                {banner.message}
              </Alert>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-1">
            <div className="mb-4 mt-3">
              <FloatingLabelInput
                id="login-email"
                label="Email Address"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }))
                  }
                }}
                error={fieldErrors.email}
                required
                disabled={isSubmitting || pendingSocial !== null}
              />
            </div>

            <div className="mt-3">
              <FloatingLabelInput
                id="login-password"
                label="Password"
                revealable
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }))
                  }
                }}
                error={fieldErrors.password}
                required
                disabled={isSubmitting || pendingSocial !== null}
              />
            </div>

            <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <Label
                htmlFor="login-remember"
                className="min-h-11 cursor-pointer gap-3 text-xs font-normal"
              >
                <Checkbox
                  id="login-remember"
                  checked={remember}
                  onCheckedChange={(checked) => setRemember(checked === true)}
                  disabled={isSubmitting || pendingSocial !== null}
                />
                Remember me
              </Label>
              <Link
                to="/forgot-password"
                className="inline-flex min-h-11 items-center text-xs font-semibold text-primary hover:text-primary-hover"
              >
                Forgot Password?
              </Link>
            </div>

            <FormButton
              type="submit"
              fullWidth
              isLoading={isSubmitting}
              textSize="sm"
              loadingLabel="Logging In…"
              disabled={pendingSocial !== null}
              className="mb-2 mt-1 min-h-12 rounded-full"
            >
              Log In
            </FormButton>
          </form>

          <div className="mb-4 mt-3 flex items-center gap-4">
            <Separator className="flex-1" />
            <span className="text-sm font-semibold tracking-wide text-ink-secondary">
              OR CONTINUE WITH
            </span>
            <Separator className="flex-1" />
          </div>

          <div role="group" aria-label="Social sign-in options" className="grid grid-cols-3 gap-2">
            <ShadcnButton
              type="button"
              variant="outline"
              onClick={() => handleSocialClick('google')}
              disabled={socialDisabled}
              aria-label="Continue with Google"
              aria-busy={pendingSocial === 'google' || undefined}
              className="mb-2 w-full px-2 py-2"
            >
              <GoogleIcon className="h-5 w-5 shrink-0" />
              <span className="hidden min-[360px]:inline">
                {pendingSocial === 'google' ? 'Connecting…' : 'Google'}
              </span>
            </ShadcnButton>

            <ShadcnButton
              type="button"
              variant="outline"
              onClick={() => handleSocialClick('facebook')}
              disabled={socialDisabled}
              aria-label="Continue with Facebook"
              aria-busy={pendingSocial === 'facebook' || undefined}
              className="mb-2 w-full px-2 py-2"
            >
              <FacebookIcon className="h-5 w-5 shrink-0" />
              <span className="hidden min-[360px]:inline">
                {pendingSocial === 'facebook' ? 'Connecting…' : 'Facebook'}
              </span>
            </ShadcnButton>

            <ShadcnButton
              type="button"
              variant="outline"
              onClick={() => handleSocialClick('apple')}
              disabled={socialDisabled}
              aria-label="Continue with Apple"
              aria-busy={pendingSocial === 'apple' || undefined}
              className="mb-2 w-full px-2 py-2"
            >
              <AppleIcon className="h-5 w-5 shrink-0" />
              <span className="hidden min-[360px]:inline">
                {pendingSocial === 'apple' ? 'Connecting…' : 'Apple'}
              </span>
            </ShadcnButton>
          </div>

          <p className="mb-10 mt-1 text-justify text-[13px] text-ink-secondary">
            New to Aurelia Portal? Choose Google, Facebook, or Apple above to create or log in to your account.
          </p>

          <footer className="flex flex-col items-center text-center text-xs text-ink-secondary">
            <BrandLogo size="xs" className="mb-2" />
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-1.5 text-[11px] leading-[1.15]">
              <span>© 2027</span>
              <Link to="/terms-of-service" className="text-ink-secondary hover:text-ink">
                Aurelia Portal Terms
              </Link>
              <Link to="/privacy-policy" className="text-ink-secondary hover:text-ink">
                Privacy Policy
              </Link>
              <span>Cookies Policy</span>
              <span>Report a Problem</span>
            </div>
          </footer>
        </div>
      </section>

      {showTermsNotice ? (
        <div
          role="status"
          aria-label="Terms and privacy notice"
          onClick={dismissTermsNotice}
          className={`fixed inset-x-0 bottom-0 z-50 flex min-h-10 max-h-12 items-center gap-3 border-t border-border-decorative bg-surface px-4 py-0.5 shadow-sm transition-opacity duration-500 sm:px-8 ${
            termsNoticeLeaving ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <button
            type="button"
            aria-label="Close terms and privacy notice"
            onClick={(event) => {
              event.stopPropagation()
              dismissTermsNotice()
            }}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-secondary hover:bg-border-decorative/60 hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <p className="text-xs text-ink-secondary">
            By continuing, you agree to our{' '}
            <Link
              to="/terms-of-service"
              onClick={(event) => event.stopPropagation()}
              className="font-semibold text-primary"
            >
              Terms of Service
            </Link>{' '}
            and acknowledge our{' '}
            <Link
              to="/privacy-policy"
              onClick={(event) => event.stopPropagation()}
              className="font-semibold text-primary"
            >
              Privacy Policy
            </Link>
          </p>
        </div>
      ) : null}
    </main>
  )
}
