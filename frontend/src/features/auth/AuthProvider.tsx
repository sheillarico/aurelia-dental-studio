import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { ApiError } from '../../shared/api/client'
import { completeOnboardingRequest, fetchMeRequest, loginRequest, logoutRequest } from './api'
import { AuthContext } from './auth-context'
import type { AuthStatus } from './auth-context'
import type {
  AuthResponse,
  AuthUser,
  CompleteOnboardingInput,
  LoginInput,
} from './types'

interface AuthProviderProps {
  children: ReactNode
}

/**
 * Non-optimistic session auth: local user state is only set after Laravel confirms
 * the session (or clears it on logout). Never stores tokens in localStorage.
 */
export default function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [sessionError, setSessionError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    fetchMeRequest()
      .then((data) => {
        if (!active) return
        setUser(data.user)
        setStatus('authenticated')
        setSessionError(null)
      })
      .catch((error: unknown) => {
        if (!active) return
        setUser(null)
        setStatus('unauthenticated')
        if (error instanceof ApiError && error.status !== 401) {
          setSessionError(error.message)
        } else {
          setSessionError(null)
        }
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null)
      setStatus('unauthenticated')
    }
    window.addEventListener('aurelia:unauthenticated', handleUnauthorized)
    return () => window.removeEventListener('aurelia:unauthenticated', handleUnauthorized)
  }, [])

  const signIn = useCallback(async (input: LoginInput): Promise<AuthResponse> => {
    const result = await loginRequest(input)
    setUser(result.user)
    setStatus('authenticated')
    setSessionError(null)
    return result
  }, [])

  const signOut = useCallback(async (): Promise<void> => {
    try {
      await logoutRequest()
    } catch {
      // Always clear local UI session even if the network dropped during logout;
      // server-side session invalidation is attempted above via POST /api/auth/logout.
    } finally {
      setUser(null)
      setStatus('unauthenticated')
      setSessionError(null)
    }
  }, [])

  const completeOnboarding = useCallback(
    async (input: CompleteOnboardingInput): Promise<AuthResponse> => {
      const result = await completeOnboardingRequest(input)
      setUser(result.user)
      setStatus('authenticated')
      setSessionError(null)
      return result
    },
    [],
  )

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const data = await fetchMeRequest()
      setUser(data.user)
      setStatus('authenticated')
      return data.user
    } catch {
      setUser(null)
      setStatus('unauthenticated')
      return null
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      status,
      sessionError,
      signIn,
      signOut,
      completeOnboarding,
      refreshUser,
    }),
    [user, status, sessionError, signIn, signOut, completeOnboarding, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
