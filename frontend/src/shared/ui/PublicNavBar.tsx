import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import BrandLogo from './BrandLogo'

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'Dentists', to: '/dentists' },
  { label: 'Branches', to: '/branches' },
  { label: 'Contact', to: '/contact' },
] as const

function navLinkClass(isActive: boolean): string {
  return [
    'inline-flex min-h-11 items-center rounded-lg px-2 tracking-wide transition-colors duration-200 sm:px-3 sm:text-base',
    isActive
      ? 'font-bold text-surface'
      : 'font-medium text-surface/90 hover:text-surface',
  ].join(' ')
}

export default function PublicNavBar() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b border-surface/10 bg-gradient-to-r from-primary via-primary to-primary-hover text-surface transition-shadow duration-300',
        scrolled ? 'shadow-lg shadow-ink/25' : 'shadow-md shadow-ink/20',
      )}
    >
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
        <BrandLogo size="sm" to="/" tone="onPrimary" />

        <nav
          aria-label="Main navigation"
          className="ml-auto flex flex-wrap items-center justify-end gap-1 sm:gap-2"
        >
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) => navLinkClass(isActive)}
            >
              {link.label}
            </NavLink>
          ))}

          <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-surface/20 sm:block" />

          <Button
            asChild
            variant="outline"
            className="h-10 min-h-10 rounded-full border-surface bg-surface px-6 py-0 text-primary shadow-sm shadow-ink/10 transition-[color,box-shadow] duration-200 hover:bg-surface hover:text-primary-hover hover:shadow-md hover:shadow-ink/15"
          >
            <Link to="/login">Log In</Link>
          </Button>
        </nav>
      </div>
    </header>
  )
}
