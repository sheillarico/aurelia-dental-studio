import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { Button as ShadcnButton } from '@/components/ui/button'
import BrandLogo from '../../shared/ui/BrandLogo'
import Button from '../../shared/ui/Button'
import { ROLE_LABELS } from './rbac'
import { useAuth } from './useAuth'

interface DashboardLayoutProps {
  children: ReactNode
}

interface NavItem {
  to: string
  label: string
}

function navItemsForRole(role: string): NavItem[] {
  switch (role) {
    case 'patient':
      return [{ to: '/my/appointments', label: 'My Appointments' }]
    case 'dentist':
      return [{ to: '/dentist/schedule', label: 'My Schedule' }]
    case 'staff':
      return [{ to: '/staff', label: 'Branch Dashboard' }]
    case 'owner':
      return [{ to: '/owner', label: 'Owner Dashboard' }]
    default:
      return []
  }
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    if (!sidebarOpen) {
      return
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [sidebarOpen])

  if (!user) {
    return null
  }

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    await signOut()
    navigate('/login', { replace: true })
  }

  const roleLabel = ROLE_LABELS[user.role]
  const navItems = navItemsForRole(user.role)
  const isPatient = user.role === 'patient'

  const roleBadge = (
    <span className="inline-flex items-center gap-2 rounded-lg border border-primary-border bg-primary-soft px-3 py-1.5 text-sm font-semibold text-primary">
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-primary" />
      {roleLabel}
    </span>
  )

  const branchSummary = () => {
    if (user.role === 'staff') {
      return user.branch?.name ?? 'No branch assigned yet'
    }
    if (user.role === 'dentist') {
      if (user.branches.length === 0) return 'No branches assigned yet'
      return user.branches.map((branch) => branch.name).join(', ')
    }
    if (user.role === 'owner') {
      return 'All branches'
    }
    return 'All AURELIA branches'
  }

  if (isPatient) {
    return (
      <div className="flex min-h-screen flex-col bg-page">
        <header className="border-b border-border-decorative bg-surface">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <BrandLogo size="sm" to="/my/appointments" />
            <div className="flex flex-wrap items-center gap-3">
              {roleBadge}
              <Button
                variant="secondary"
                onClick={handleLogout}
                isLoading={loggingOut}
                loadingLabel="Signing out…"
              >
                Sign Out
              </Button>
            </div>
          </div>
          <nav
            aria-label="Patient navigation"
            className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 pb-3 sm:px-6"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-primary-soft text-primary'
                      : 'text-ink-secondary hover:bg-border-decorative hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>

        <footer className="border-t border-border-decorative bg-surface">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 text-sm text-ink-secondary sm:px-6">
            <p>Signed in as {user.email}</p>
            <nav aria-label="Legal links" className="flex flex-wrap gap-4">
              <Link
                to="/privacy-policy"
                className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline"
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms-of-service"
                className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline"
              >
                Terms of Service
              </Link>
            </nav>
          </div>
        </footer>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-page lg:flex">
      {/* Mobile top bar with collapsible menu button */}
      <div className="flex items-center justify-between gap-4 border-b border-border-decorative bg-surface px-4 py-3 lg:hidden">
        <div className="flex items-center gap-3">
          <ShadcnButton
            type="button"
            variant="outline"
            size="icon"
            aria-expanded={sidebarOpen}
            aria-controls="dashboard-sidebar"
            aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            {sidebarOpen ? (
              <X className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Menu className="h-6 w-6" aria-hidden="true" />
            )}
          </ShadcnButton>
          <BrandLogo size="sm" />
        </div>
        {roleBadge}
      </div>

      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close navigation menu backdrop"
          tabIndex={-1}
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-ink/40 lg:hidden"
        />
      ) : null}

      <aside
        id="dashboard-sidebar"
        aria-label="Role navigation panel"
        className={[
          'border-r border-border-decorative bg-surface lg:block lg:w-72 lg:shrink-0',
          sidebarOpen
            ? 'fixed inset-y-0 left-0 z-40 block w-72 max-w-[85vw] overflow-y-auto shadow-lg lg:static lg:z-auto lg:shadow-none'
            : 'hidden',
        ].join(' ')}
      >
        <div className="flex min-h-full flex-col p-5">
          <div className="hidden lg:block">
            <BrandLogo size="sm" to={navItems[0]?.to ?? '/login'} />
          </div>

          <div className="mt-6 rounded-xl border border-border-decorative bg-page p-4 lg:mt-8">
            {roleBadge}
            <p className="mt-3 break-words text-base font-semibold text-ink">{user.name}</p>
            <p className="mt-1 break-words text-sm text-ink-secondary">{user.email}</p>
          </div>

          <nav aria-label="Dashboard navigation" className="mt-6 space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-primary text-surface'
                      : 'text-ink hover:bg-primary-border/40 hover:text-primary'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-8 rounded-xl border border-border-decorative p-4">
            <p className="text-sm font-semibold text-ink-secondary">Branch scope</p>
            <p className="mt-1 text-base font-medium text-ink">{branchSummary()}</p>
          </div>

          <div className="mt-auto space-y-3 pt-8">
            <nav aria-label="Legal information" className="flex flex-col gap-1">
              <Link
                to="/privacy-policy"
                onClick={() => setSidebarOpen(false)}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms-of-service"
                onClick={() => setSidebarOpen(false)}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
              >
                Terms of Service
              </Link>
            </nav>
            <Button
              variant="secondary"
              fullWidth
              onClick={handleLogout}
              isLoading={loggingOut}
              loadingLabel="Signing out…"
            >
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="w-full flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  )
}
