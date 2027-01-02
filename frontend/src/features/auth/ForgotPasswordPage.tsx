import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../../shared/api/client'
import AuthCardLayout from '../../shared/layouts/AuthCardLayout'
import Alert from '../../shared/ui/Alert'
import Button from '../../shared/ui/Button'
import TextInput from '../../shared/ui/TextInput'
import { forgotPasswordRequest } from './api'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | undefined>(undefined)
  const [formError, setFormError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const trimmed = email.trim()
    if (!trimmed) {
      setEmailError('Please enter your email address.')
      document.getElementById('forgot-email')?.focus()
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Please enter a valid email address.')
      document.getElementById('forgot-email')?.focus()
      return
    }

    setEmailError(undefined)
    setFormError(null)
    setSuccessMessage(null)
    setIsSubmitting(true)

    try {
      const result = await forgotPasswordRequest(trimmed)
      // Generic non-enumerating server message, identical for registered and unregistered emails.
      setSuccessMessage(result.message)
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'validation_failed' && error.fieldErrors.email?.[0]) {
          setEmailError(error.fieldErrors.email[0])
        } else if (error.code === 'too_many_attempts' && error.retryAfter) {
          setFormError(
            `Too many reset requests. Please wait ${error.retryAfter} seconds before trying again.`,
          )
        } else {
          setFormError(error.message)
        }
      } else {
        setFormError('We could not send a reset request right now. Please try again in a moment.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthCardLayout
      title="Forgot Password"
      description="Enter your email address below. If an account exists for that email, we will send you a link to reset your password."
      maxWidth="lg"
    >
      <div className="space-y-4">
        {successMessage ? (
          <Alert variant="success" title="Check your email" id="forgot-success">
            {successMessage}
          </Alert>
        ) : null}
        {formError ? (
          <Alert variant="error" id="forgot-error">
            {formError}
          </Alert>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <TextInput
          id="forgot-email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (emailError) setEmailError(undefined)
          }}
          error={emailError}
          required
          disabled={isSubmitting}
        />

        <Button type="submit" fullWidth isLoading={isSubmitting} loadingLabel="Sending…" className="min-h-12">
          Send Reset Link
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

      <p className="mt-2 text-center text-sm text-ink-secondary">
        Password reset links expire after 60 minutes and can be used only once. If you signed up with
        social login, setting a password here lets you also sign in with email and password.
      </p>
    </AuthCardLayout>
  )
}
