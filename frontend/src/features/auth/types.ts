export type UserRole = 'patient' | 'dentist' | 'staff' | 'owner'

export type SocialProvider = 'google' | 'facebook' | 'apple'

export interface BranchSummary {
  id: number
  name: string
}

export interface AuthUser {
  id: number
  name: string
  email: string
  role: UserRole
  branch_id: number | null
  branch: BranchSummary | null
  branches: BranchSummary[]
  email_verified_at: string | null
}

export interface AuthResponse {
  user: AuthUser
  redirect_to: string
}

export interface MessageResponse {
  message: string
}

export type ProvidersAvailability = Record<SocialProvider, boolean>

export interface ProvidersResponse {
  providers: ProvidersAvailability
}

export interface OnboardingPrefill {
  provider: string
  name: string
  email: string | null
}

export interface OnboardingPrefillResponse {
  onboarding: OnboardingPrefill
}

export interface LoginInput {
  email: string
  password: string
  remember: boolean
}

export interface CompleteOnboardingInput {
  name: string
  email: string
  privacy_notice_accepted: boolean
}
