import { createContext } from 'react'
import type {
  AuthResponse,
  AuthUser,
  CompleteOnboardingInput,
  LoginInput,
} from './types'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export interface AuthContextValue {
  user: AuthUser | null
  status: AuthStatus
  sessionError: string | null
  signIn: (input: LoginInput) => Promise<AuthResponse>
  signOut: () => Promise<void>
  completeOnboarding: (input: CompleteOnboardingInput) => Promise<AuthResponse>
  refreshUser: () => Promise<AuthUser | null>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
