import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button as ShadcnButton } from '@/components/ui/button'
import { ApiError } from '../../shared/api/client'
import AuthCardLayout from '../../shared/layouts/AuthCardLayout'
import Alert from '../../shared/ui/Alert'
import Button from '../../shared/ui/Button'
import PasswordInput from '../../shared/ui/PasswordInput'
import TextInput from '../../shared/ui/TextInput'
import { resetPasswordRequest } from './api'

interface ResetFieldErrors {
  email?: string
  password?: string
}

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const token = searchParams.get('token') ?? ''
  const initialEmail = searchParams.get('email') ?? ''

  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ResetFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [tokenInvalid, setTokenInvalid] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!token) {
    return (
      <AuthCardLayout
        title="Reset your password"
        description="We could not find a reset token in this link."
        maxWidth="lg"
      >
        <Alert variant="warning" title="Incomplete reset link">
          This password reset link is incomplete or invalid. Please request a new password reset link
          and open it directly from your email.
        </Alert>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <ShadcnButton asChild>
            <Link to="/forgot-password">Request a new reset link</Link>
          </ShadcnButton>
          <Link
            to="/login"
            className="inline-flex min-h-11 items-center justify-center text-sm font-semibold text-primary hover:underline"
          >
            Back to Login
          </Link>
        </div>
      </AuthCardLayout>
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const nextErrors: ResetFieldErrors = {}
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.'
    }

    if (!password) {
      nextErrors.password = 'Please enter a new password.'
    } else if (password.length < 10) {
      nextErrors.password = 'Password must be at least 10 characters long.'
    } else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      nextErrors.password = 'Password must include both letters and numbers.'
    } else if (password !== passwordConfirmation) {
      nextErrors.password = 'Password confirmation does not match.'
    }

    if (nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors)
      setFormError(null)
      document.getElementById(nextErrors.email ? 'reset-email' : 'reset-password')?.focus()
      return
    }

    setFieldErrors({})
    setFormError(null)
    setTokenInvalid(false)
    setIsSubmitting(true)

    try {
      await resetPasswordRequest({
        token,
        email: trimmedEmail,
        password,
        password_confirmation: passwordConfirmation,
      })
      navigate('/login?reset=1', { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'invalid_reset_token') {
          setTokenInvalid(true)
          setFormError(error.message)
        } else if (error.code === 'validation_failed') {
          setFieldErrors({
            email: error.fieldErrors.email?.[0],
            password:
              error.fieldErrors.password?.[0] ?? error.fieldErrors.password_confirmation?.[0],
          })
          if (!error.fieldErrors.email?.[0] && !error.fieldErrors.password?.[0]) {
            setFormError(error.message)
          }
        } else if (error.code === 'too_many_attempts' && error.retryAfter) {
          setFormError(
            `Too many attempts. Please try again in ${error.retryAfter} seconds.`,
          )
        } else {
          setFormError(error.message)
        }
      } else {
        setFormError('We could not reset your password right now. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthCardLayout
      title="Reset Password"
      description="Choose a new password for your account. You can use this for both social and email sign-in accounts."
      maxWidth="lg"
    >
      {formError ? (
        <div className="mb-6 space-y-3">
          <Alert variant="error" id="reset-error">
            {formError}
          </Alert>
          {tokenInvalid ? (
            <Link
              to="/forgot-password"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
            >
              Request a new password reset link
            </Link>
          ) : null}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <TextInput
          id="reset-email"
          label="Email address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }))
          }}
          error={fieldErrors.email}
          required
          disabled={isSubmitting}
        />

        <PasswordInput
          id="reset-password"
          label="New password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }))
          }}
          error={fieldErrors.password}
          hint="At least 10 characters, with both letters and numbers."
          required
          disabled={isSubmitting}
        />

        <PasswordInput
          id="reset-password-confirmation"
          label="Confirm new password"
          autoComplete="new-password"
          value={passwordConfirmation}
          onChange={(event) => {
            setPasswordConfirmation(event.target.value)
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: undefined }))
            }
          }}
          required
          disabled={isSubmitting}
        />

        <Button type="submit" fullWidth isLoading={isSubmitting} loadingLabel="Resetting…" className="min-h-12">
          Reset Password
        </Button>
      </form>

      <div className="mt-4 text-center">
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
