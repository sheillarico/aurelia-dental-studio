import { apiFetch } from '../../shared/api/client'
import type {
  AuthResponse,
  CompleteOnboardingInput,
  LoginInput,
  MessageResponse,
  OnboardingPrefillResponse,
  ProvidersResponse,
  SocialProvider,
} from './types'

export function loginRequest(input: LoginInput): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: input,
  })
}

export function logoutRequest(): Promise<MessageResponse> {
  return apiFetch<MessageResponse>('/api/auth/logout', {
    method: 'POST',
  })
}

export function fetchMeRequest(): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/api/auth/me')
}

export function forgotPasswordRequest(email: string): Promise<MessageResponse> {
  return apiFetch<MessageResponse>('/api/auth/forgot-password', {
    method: 'POST',
    body: { email },
  })
}

export function resetPasswordRequest(input: {
  token: string
  email: string
  password: string
  password_confirmation: string
}): Promise<MessageResponse> {
  return apiFetch<MessageResponse>('/api/auth/reset-password', {
    method: 'POST',
    body: input,
  })
}

export function fetchProvidersRequest(): Promise<ProvidersResponse> {
  return apiFetch<ProvidersResponse>('/api/auth/providers')
}

export function fetchOnboardingRequest(): Promise<OnboardingPrefillResponse> {
  return apiFetch<OnboardingPrefillResponse>('/api/auth/onboarding')
}

export function completeOnboardingRequest(input: CompleteOnboardingInput): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/api/auth/onboarding', {
    method: 'POST',
    body: input,
  })
}

export function cancelOnboardingRequest(): Promise<MessageResponse> {
  return apiFetch<MessageResponse>('/api/auth/onboarding/cancel', {
    method: 'POST',
  })
}

export function resendVerificationRequest(): Promise<MessageResponse> {
  return apiFetch<MessageResponse>('/api/auth/email/verification-notification', {
    method: 'POST',
  })
}

/**
 * Starts a real browser OAuth round-trip through Laravel Socialite (top-level redirect,
 * never an XHR that would expose OAuth codes to frontend JavaScript).
 */
export function socialRedirectUrl(
  provider: SocialProvider,
  intendedRedirect?: string | null,
): string {
  const base = `/auth/${provider}/redirect`
  if (!intendedRedirect) {
    return base
  }
  return `${base}?redirect=${encodeURIComponent(intendedRedirect)}`
}
