const CSRF_ENDPOINT = '/sanctum/csrf-cookie'

let csrfPromise: Promise<void> | null = null

/**
 * Reads Laravel's encrypted XSRF-TOKEN cookie and URL-decodes it once.
 * The server decrypts X-XSRF-TOKEN itself, so we never decrypt it in JavaScript.
 */
export function readXsrfToken(): string | null {
  if (typeof document === 'undefined') {
    return null
  }

  const entry = document.cookie
    .split('; ')
    .find((part) => part.startsWith('XSRF-TOKEN='))

  if (!entry) {
    return null
  }

  const rawValue = entry.slice('XSRF-TOKEN='.length)
  if (!rawValue) {
    return null
  }

  try {
    return decodeURIComponent(rawValue)
  } catch {
    return rawValue
  }
}

/**
 * Ensures a session + XSRF-TOKEN cookie exists (deduplicating concurrent calls).
 */
export async function ensureCsrfCookie(force = false): Promise<string | null> {
  const existing = readXsrfToken()
  if (!force && existing) {
    return existing
  }

  if (!csrfPromise) {
    csrfPromise = fetch(CSRF_ENDPOINT, {
      method: 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`CSRF cookie request failed with status ${response.status}`)
        }
      })
      .finally(() => {
        csrfPromise = null
      })
  }

  await csrfPromise
  return readXsrfToken()
}
