import { lazy, Suspense, useLayoutEffect } from 'react'
import { BrowserRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import ErrorBoundary from './shared/ui/ErrorBoundary'
import FullPageLoader from './shared/ui/FullPageLoader'
import PageTransition from './shared/ui/PageTransition'
import PublicLayout from './shared/layouts/PublicLayout'
import AuthProvider from './features/auth/AuthProvider'
import ProtectedRoute from './features/auth/ProtectedRoute'
import LoginPage from './features/auth/LoginPage'
import ForgotPasswordPage from './features/auth/ForgotPasswordPage'
import ResetPasswordPage from './features/auth/ResetPasswordPage'
import OnboardingPage from './features/auth/OnboardingPage'
import PrivacyPolicyPage from './features/auth/PrivacyPolicyPage'
import TermsOfServicePage from './features/auth/TermsOfServicePage'
import NotFoundPage from './features/auth/NotFoundPage'
import DashboardLayout from './features/auth/DashboardLayout'
import HomePage from './features/public/HomePage'
import PublicPlaceholderPage from './features/public/PublicPlaceholderPage'

// Role dashboards are lazy loaded per frontend/AGENTS.md.
const MyAppointmentsPage = lazy(() => import('./features/auth/dashboards/MyAppointmentsPage'))
const MySchedulePage = lazy(() => import('./features/auth/dashboards/MySchedulePage'))
const StaffDashboardPage = lazy(() => import('./features/auth/dashboards/StaffDashboardPage'))
const OwnerDashboardPage = lazy(() => import('./features/auth/dashboards/OwnerDashboardPage'))

function AnimatedRoutes() {
  const location = useLocation()

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  return (
    <Routes location={location}>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<PublicPlaceholderPage title="About Us" />} />
        <Route path="/services" element={<PublicPlaceholderPage title="Services" />} />
        <Route path="/dentists" element={<PublicPlaceholderPage title="Dentists" />} />
        <Route path="/branches" element={<PublicPlaceholderPage title="Branches" />} />
        <Route path="/gallery" element={<PublicPlaceholderPage title="Gallery" />} />
        <Route path="/reviews" element={<PublicPlaceholderPage title="Reviews" />} />
        <Route path="/contact" element={<PublicPlaceholderPage title="Contact Us" />} />
        <Route path="/book-appointment" element={<PublicPlaceholderPage title="Book Appointment" />} />
      </Route>

      <Route
        element={
          <PageTransition>
            <Outlet />
          </PageTransition>
        }
      >
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms-of-service" element={<TermsOfServicePage />} />

        <Route
          path="/my/appointments"
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <DashboardLayout>
                <MyAppointmentsPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dentist/schedule"
          element={
            <ProtectedRoute allowedRoles={['dentist']}>
              <DashboardLayout>
                <MySchedulePage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff"
          element={
            <ProtectedRoute allowedRoles={['staff']}>
              <DashboardLayout>
                <StaffDashboardPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner"
          element={
            <ProtectedRoute allowedRoles={['owner']}>
              <DashboardLayout>
                <OwnerDashboardPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <Suspense fallback={<FullPageLoader />}>
            <AnimatedRoutes />
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
