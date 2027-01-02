import { ensureCsrfCookie, readXsrfToken } from './csrf'

export interface ApiErrorOptions {
  status: number
  code: string
  message: string
  fieldErrors?: Record<string, string[]>
  retryAfter?: number | null
  redirectTo?: string | null
}

/**
 * Typed error for every non-2xx API response and network failure.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fieldErrors: Record<string, string[]>
  readonly retryAfter: number | null
  readonly redirectTo: string | null

  constructor(options: ApiErrorOptions) {
    super(options.message)
    this.name = 'ApiError'
    this.status = options.status
    this.code = options.code
    this.fieldErrors = options.fieldErrors ?? {}
    this.retryAfter = options.retryAfter ?? null
    this.redirectTo = options.redirectTo ?? null
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

const SILENT_401_PREFIXES = [
  '/api/auth/me',
  '/api/auth/login',
  '/api/auth/onboarding',
  '/api/auth/forgot-password',
]

function defaultMessageForStatus(status: number): string {
  switch (status) {
    case 401:
      return 'Please sign in to continue.'
    case 403:
      return 'You do not have permission to do that.'
    case 404:
      return 'The requested page or record was not found.'
    case 419:
      return 'Your session page expired. Please try again.'
    case 422:
      return 'Please check the information you entered and try again.'
    case 429:
      return 'Too many attempts. Please wait a moment and try again.'
    default:
      return status >= 500
        ? 'Something went wrong on our end. Please try again in a moment.'
        : 'We could not complete your request. Please try again.'
  }
}

function parseFieldErrors(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }

  const result: Record<string, string[]> = {}
  for (const [key, fieldValue] of Object.entries(value as Record<string, unknown>)) {
    if (Array.isArray(fieldValue)) {
      const messages = fieldValue.filter(
        (item): item is string => typeof item === 'string' && item.length > 0,
      )
      if (messages.length > 0) {
        result[key] = messages
      }
    } else if (typeof fieldValue === 'string' && fieldValue.length > 0) {
      result[key] = [fieldValue]
    }
  }
  return result
}

async function sendOnce(
  path: string,
  options: ApiRequestOptions,
  method: string,
  forceCsrf: boolean,
): Promise<Response> {
  try {
    const headers = new Headers({
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    })

    let bodyInit: BodyInit | undefined
    if (options.body !== undefined) {
      headers.set('Content-Type', 'application/json')
      bodyInit = JSON.stringify(options.body)
    }

    if (method !== 'GET' && method !== 'HEAD') {
      await ensureCsrfCookie(forceCsrf)
      const token = readXsrfToken()
      if (token) {
        headers.set('X-XSRF-TOKEN', token)
      }
    }

    return await fetch(path, {
      method,
      headers,
      credentials: 'include',
      body: bodyInit,
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError({
      status: 0,
      code: 'network_error',
      message: "We couldn't reach the server. Please check your connection and try again.",
    })
  }
}

export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET'
  let response = await sendOnce(path, options, method, false)
  if (response.status === 419 && method !== 'GET') {
    // Session cookie/token rotated: fetch a fresh CSRF cookie and retry once.
    response = await sendOnce(path, options, method, true)
  }

  const text = await response.text()
  let payload: Record<string, unknown> = {}
  if (text) {
    try {
      const parsed: unknown = JSON.parse(text)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        payload = parsed as Record<string, unknown>
      }
    } catch {
      payload = {}
    }
  }

  if (!response.ok) {
    const retryHeader = response.headers.get('Retry-After')
    const retryAfterNumber = retryHeader !== null ? Number.parseInt(retryHeader, 10) : Number.NaN

    if (
      response.status === 401 &&
      !SILENT_401_PREFIXES.some((prefix) => path.startsWith(prefix)) &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(new CustomEvent('aurelia:unauthenticated'))
    }

    throw new ApiError({
      status: response.status,
      code: typeof payload.code === 'string' ? payload.code : 'http_error',
      message:
        typeof payload.message === 'string' && payload.message.length > 0
          ? payload.message
          : defaultMessageForStatus(response.status),
      fieldErrors: parseFieldErrors(payload.errors),
      retryAfter:
        Number.isFinite(retryAfterNumber) && retryAfterNumber > 0 ? retryAfterNumber : null,
      redirectTo: typeof payload.redirect_to === 'string' ? payload.redirect_to : null,
    })
  }

  return payload as T
}
