import type { AuthUser, UserRole } from './types'

export const ROLE_HOME_PATHS: Record<UserRole, string> = {
  patient: '/my/appointments',
  dentist: '/dentist/schedule',
  staff: '/staff',
  owner: '/owner',
}

export const ROLE_PREFIXES: Record<UserRole, string> = {
  patient: '/my',
  dentist: '/dentist',
  staff: '/staff',
  owner: '/owner',
}

export const ROLE_LABELS: Record<UserRole, string> = {
  patient: 'Patient',
  dentist: 'Dentist',
  staff: 'Staff',
  owner: 'Owner',
}

const PUBLIC_EXACT = ['/', '/privacy-policy', '/terms-of-service']
const SAFE_QUERY_KEYS = ['branch', 'service', 'dentist', 'date', 'time', 'step']

function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

export function homePathForRole(role: UserRole): string {
  return ROLE_HOME_PATHS[role]
}

/**
 * Client-side mirror of backend App\Support\RedirectTarget::sanitize().
 * Prevents open redirects and strips non-allowlisted query parameters.
 */
export function sanitizeRedirectTarget(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string' || raw === '' || raw.length > 2048) {
    return null
  }

  if (!raw.startsWith('/') || raw.startsWith('//')) {
    return null
  }

  for (const char of raw) {
    const code = char.charCodeAt(0)
    if (code <= 32 || code === 127 || char === '\\') {
      return null
    }
  }

  const lower = raw.toLowerCase()
  for (const encoded of ['%2f', '%5c', '%00', '%2e']) {
    if (lower.includes(encoded)) {
      return null
    }
  }

  const withoutHash = raw.split('#', 1)[0] ?? ''
  const questionIndex = withoutHash.indexOf('?')
  const rawPath = questionIndex === -1 ? withoutHash : withoutHash.slice(0, questionIndex)
  const rawQuery = questionIndex === -1 ? '' : withoutHash.slice(questionIndex + 1)

  if (rawPath.includes('://')) {
    return null
  }

  const segments: string[] = []
  for (const segment of rawPath.split('/')) {
    if (segment === '' || segment === '.') {
      continue
    }
    if (segment === '..') {
      if (segments.length === 0) {
        return null
      }
      segments.pop()
      continue
    }
    segments.push(segment)
  }

  const normalizedPath = `/${segments.join('/')}`
  if (!rawQuery) {
    return normalizedPath
  }

  const params = new URLSearchParams()
  for (const pair of rawQuery.split('&')) {
    if (!pair) {
      continue
    }
    const equalsIndex = pair.indexOf('=')
    const rawKey = equalsIndex === -1 ? pair : pair.slice(0, equalsIndex)
    const rawValue = equalsIndex === -1 ? '' : pair.slice(equalsIndex + 1)
    const key = safeDecode(rawKey)
    const value = safeDecode(rawValue)
    if (key !== null && value !== null && SAFE_QUERY_KEYS.includes(key) && value.length <= 100) {
      params.set(key, value)
    }
  }

  const queryString = params.toString()
  return queryString ? `${normalizedPath}?${queryString}` : normalizedPath
}

/**
 * Scopes an intended path to the user's role prefix or safe public pages, mirroring
 * backend RedirectTarget::forRole(). Falls back to the role's home path.
 */
export function resolveRedirectForRole(
  raw: string | null | undefined,
  role: UserRole,
): string {
  const safe = sanitizeRedirectTarget(raw)
  if (safe !== null) {
    const path = safe.split('?', 1)[0] ?? safe
    if (PUBLIC_EXACT.includes(path)) {
      return safe
    }
    const prefix = ROLE_PREFIXES[role]
    if (path === prefix || path.startsWith(`${prefix}/`)) {
      return safe
    }
  }

  return ROLE_HOME_PATHS[role]
}

export function resolvePostAuthTarget(
  user: Pick<AuthUser, 'role'>,
  intended: string | null | undefined,
  serverFallback?: string | null,
): string {
  const candidate = intended && intended.trim() !== '' ? intended : (serverFallback ?? null)
  return resolveRedirectForRole(candidate, user.role)
}
