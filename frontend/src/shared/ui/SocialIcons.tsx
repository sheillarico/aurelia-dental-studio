interface IconProps {
  className?: string
}

/** Official Google four-color G mark (brand color fills only inside brand icon SVG). */
export function GoogleIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  )
}

/** Official Facebook f mark on brand blue (brand color fills only inside brand icon SVG). */
export function FacebookIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#1877F2"
        d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
      />
    </svg>
  )
}

/** Monochrome Apple logo mark (inherits button text color). */
export function AppleIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`${className} text-ink`} fill="currentColor">
      <path d="M16.36 12.76c.02 2.9 2.54 3.86 2.57 3.87-.02.07-.4 1.36-1.31 2.69-.79 1.16-1.61 2.32-2.9 2.34-1.27.02-1.68-.75-3.13-.75-1.45 0-1.91.73-3.11.77-1.25.04-2.2-1.25-3-2.41-1.64-2.37-2.89-6.69-1.21-9.61.84-1.45 2.34-2.37 3.97-2.39 1.23-.02 2.39.82 3.13.82.74 0 2.14-1.01 3.61-.86.61.03 2.33.25 3.44 1.86-.09.06-2.05 1.2-2.04 3.67ZM14.08 5.86c.66-.8 1.11-1.91.99-3.01-.95.04-2.11.63-2.8 1.43-.61.71-1.15 1.85-1.01 2.93 1.06.08 2.15-.54 2.82-1.35Z" />
    </svg>
  )
}
