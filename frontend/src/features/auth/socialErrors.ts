export function socialProviderLabel(rawProvider: string | null | undefined): string {
  switch ((rawProvider ?? '').toLowerCase()) {
    case 'google':
      return 'Google'
    case 'facebook':
      return 'Facebook'
    case 'apple':
      return 'Apple'
    default:
      return 'social provider'
  }
}

export interface SocialErrorInfo {
  title: string
  message: string
}

/**
 * Maps only known backend social_error codes to friendly, non-technical copy.
 * Never echoes raw query parameters into the DOM.
 */
export function describeSocialError(
  code: string | null | undefined,
  rawProvider?: string | null,
): SocialErrorInfo | null {
  if (!code) {
    return null
  }

  const providerName = socialProviderLabel(rawProvider)

  switch (code) {
    case 'provider_not_configured':
      return {
        title: `${providerName} sign-in is not available yet`,
        message: `${providerName} sign-in has not been configured on this server. You can still sign in with your email and password below, or try another sign-in method.`,
      }
    case 'access_denied':
      return {
        title: 'Sign-in was cancelled',
        message: `You cancelled or declined access on ${providerName}, so you were not signed in. You can try again or use your email and password.`,
      }
    case 'invalid_state':
      return {
        title: 'Please try signing in again',
        message: `Your ${providerName} sign-in session could not be verified or has expired. Please select your social account again from this page.`,
      }
    case 'oauth_failed':
      return {
        title: "We couldn't complete social sign-in",
        message: `Something went wrong while contacting ${providerName}. Please try again, or sign in with your email and password.`,
      }
    case 'email_exists_link_required':
      return {
        title: 'An account with this email already exists',
        message: `For your security, a ${providerName} identity is never linked to an existing account just because the email addresses match. Please sign in with your email and password above to access your existing account.`,
      }
    case 'role_restricted':
      return {
        title: 'Social sign-in is for patient accounts',
        message: 'Dentists, staff, and the clinic owner sign in with email and password only. Please use your clinic email and password below.',
      }
    case 'account_deactivated':
      return {
        title: 'This account is deactivated',
        message: 'This account has been deactivated. Please contact the clinic for assistance.',
      }
    case 'session_required':
      return {
        title: 'Browser session needed',
        message: 'Your browser session is required to start social sign-in. Please refresh this page and try again.',
      }
    default:
      return {
        title: "We couldn't complete social sign-in",
        message: 'Please try again, or sign in with your email and password below.',
      }
  }
}
