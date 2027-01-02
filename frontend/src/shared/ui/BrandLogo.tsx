import { Link } from 'react-router-dom'

interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg'
  to?: string
  className?: string
  /** 'onPrimary' renders the light-on-teal variant for the green navbar. */
  tone?: 'default' | 'onPrimary'
}

const SIZES = {
  xs: { box: 'h-7 w-7', tooth: 'h-4 w-4', title: 'text-sm', subtitle: 'text-xs' },
  sm: { box: 'h-10 w-10', tooth: 'h-6 w-6', title: 'text-lg', subtitle: 'text-sm' },
  md: { box: 'h-11 w-11', tooth: 'h-7 w-7', title: 'text-xl', subtitle: 'text-sm' },
  lg: { box: 'h-14 w-14', tooth: 'h-9 w-9', title: 'text-2xl', subtitle: 'text-sm' },
} as const

export default function BrandLogo({
  size = 'md',
  to,
  className = '',
  tone = 'default',
}: BrandLogoProps) {
  const s = SIZES[size]
  const onPrimary = tone === 'onPrimary'

  const content = (
    <span className={`inline-flex items-center gap-3 ${className}`.trim()}>
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center rounded-xl ${onPrimary ? 'bg-surface' : 'bg-primary'} ${s.box}`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className={`${s.tooth} ${onPrimary ? 'text-primary' : 'text-surface'}`}
        >
          <path
            d="M10.5 6.5c-2.8 0-4.5 2.3-4.5 5 0 3 1.5 5.3 2.3 8.5.5 2.2.9 5.5 2.7 5.5 1.5 0 1.8-2.8 2.3-4.7.4-1.4 1.1-2.3 2.7-2.3s2.3.9 2.7 2.3c.5 1.9.8 4.7 2.3 4.7 1.8 0 2.2-3.3 2.7-5.5.8-3.2 2.3-5.5 2.3-8.5 0-2.7-1.7-5-4.5-5-2 0-3.3 1-5.7 1s-3.7-1-5.8-1Z"
            fill="currentColor"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={`font-semibold tracking-[0.14em] ${onPrimary ? 'text-surface' : 'text-ink'} ${s.title}`}
        >
          AURELIA
        </span>
        <span
          className={`font-medium ${onPrimary ? 'text-surface/85' : 'text-ink-secondary'} ${s.subtitle}`}
        >
          Dental Clinic
        </span>
      </span>
    </span>
  )

  if (to) {
    return (
      <Link
        to={to}
        aria-label="AURELIA Dental Clinic"
        className="inline-flex min-h-11 items-center rounded-lg"
      >
        {content}
      </Link>
    )
  }

  return content
}
