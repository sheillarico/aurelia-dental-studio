import { useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'

/** Replays the page-enter animation when the pathname changes, without remounting shared layouts. */
export default function PageTransition({ children }: { children: ReactNode }) {
  const location = useLocation()

  return (
    <div key={location.pathname} className="page-enter">
      {children}
    </div>
  )
}
