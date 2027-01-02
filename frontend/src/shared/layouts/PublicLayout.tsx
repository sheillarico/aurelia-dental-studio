import { Link, Outlet } from 'react-router-dom'
import PublicNavBar from '../ui/PublicNavBar'
import BrandLogo from '../ui/BrandLogo'
import PageTransition from '../ui/PageTransition'

const FOOTER_LINKS = [
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'Dentists', to: '/dentists' },
  { label: 'Branches', to: '/branches' },
  { label: 'Contact', to: '/contact' },
]

export default function PublicLayout() {
  return (
    <div className="min-h-screen bg-page text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-primary focus:shadow"
      >
        Skip to content
      </a>
      <PublicNavBar />
      <div id="main-content" tabIndex={-1} className="outline-none">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </div>
      <footer className="border-t border-border-decorative bg-surface">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div>
            <BrandLogo size="sm" to="/" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-secondary">
              Gentle, modern dental care that feels personal. Visit any Aurelia Dental Clinic branch for
              care you can trust.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Clinic</p>
            <ul className="mt-4 space-y-2">
              {FOOTER_LINKS.map((link) => (
                <li key={link.to}>
                  <Link className="inline-flex min-h-11 items-center text-sm text-ink-secondary hover:text-primary hover:underline" to={link.to}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Account &amp; policies</p>
            <ul className="mt-4 space-y-2">
              <li>
                <Link className="inline-flex min-h-11 items-center text-sm text-ink-secondary hover:text-primary hover:underline" to="/login">
                  Login
                </Link>
              </li>
              <li>
                <Link className="inline-flex min-h-11 items-center text-sm text-ink-secondary hover:text-primary hover:underline" to="/privacy-policy">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link className="inline-flex min-h-11 items-center text-sm text-ink-secondary hover:text-primary hover:underline" to="/terms-of-service">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border-decorative">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-sm text-ink-secondary sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p>© 2027 Aurelia Dental Clinic. All rights reserved.</p>
            <p>Care across all branches.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
