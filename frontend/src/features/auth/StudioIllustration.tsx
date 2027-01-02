/**
 * Branded inline SVG fallback shown until frontend/public/images/Aurelia_Dental_Clinic.png
 * is supplied (or if that image fails to load). Uses design-token fill classes only.
 */
export default function StudioIllustration() {
  return (
    <div
      role="img"
      aria-label="Illustration of the bright, welcoming AURELIA Dental Clinic reception"
      className="mt-8 overflow-hidden rounded-xl border border-border-decorative bg-surface shadow-sm"
    >
      <svg viewBox="0 0 560 380" className="block h-auto w-full" aria-hidden="true">
        <rect width="560" height="380" fill="currentColor" className="text-surface" />
        <rect width="560" height="380" className="fill-primary-soft" />

        {/* Soft daylight windows */}
        <rect x="44" y="40" width="150" height="190" rx="75" className="fill-surface stroke-border-decorative" strokeWidth="3" />
        <rect x="58" y="54" width="122" height="162" rx="61" className="fill-brand-decorative" />
        <line x1="119" y1="54" x2="119" y2="216" className="stroke-surface" strokeWidth="5" />
        <line x1="58" y1="135" x2="180" y2="135" className="stroke-surface" strokeWidth="5" />

        <rect x="366" y="40" width="150" height="190" rx="75" className="fill-surface stroke-border-decorative" strokeWidth="3" />
        <rect x="380" y="54" width="122" height="162" rx="61" className="fill-brand-decorative" />
        <line x1="441" y1="54" x2="441" y2="216" className="stroke-surface" strokeWidth="5" />
        <line x1="380" y1="135" x2="502" y2="135" className="stroke-surface" strokeWidth="5" />

        {/* Center framed emblem */}
        <circle cx="280" cy="126" r="64" className="fill-primary-soft stroke-primary-border" strokeWidth="3" />
        <circle cx="280" cy="126" r="48" className="fill-primary" />
        <path
          d="M263 102c-7 0-11 5.8-11 12.5 0 7.5 3.7 13.2 5.7 21.2 1.2 5.5 2.2 13.8 6.7 13.8 3.8 0 4.5-7 5.7-11.8 1-3.5 2.8-5.8 6.9-5.8s5.9 2.3 6.9 5.8c1.2 4.8 1.9 11.8 5.7 11.8 4.5 0 5.5-8.3 6.7-13.8 2-8 5.7-13.7 5.7-21.2 0-6.7-4-12.5-11-12.5-5 0-8.2 2.5-14.2 2.5s-9.2-2.5-14.8-2.5Z"
          className="fill-surface"
        />

        {/* Reception counter */}
        <rect x="120" y="236" width="320" height="14" rx="7" className="fill-primary" />
        <rect x="132" y="250" width="296" height="84" rx="8" className="fill-surface stroke-border-decorative" strokeWidth="2" />
        <rect x="148" y="264" width="264" height="56" rx="6" className="fill-brand-panel" />
        <rect x="252" y="282" width="56" height="6" rx="3" className="fill-primary" />

        {/* Floor */}
        <rect y="334" width="560" height="46" className="fill-border-decorative" />
        <rect y="334" width="560" height="3" className="fill-primary-border" />

        {/* Planter left */}
        <rect x="76" y="278" width="38" height="56" rx="8" className="fill-primary" />
        <path d="M95 278c-16-10-20-30-8-42 12 8 14 26 8 42Z" className="fill-primary" opacity="0.8" />
        <path d="M95 278c16-12 18-32 6-44-12 10-12 28-6 44Z" className="fill-primary-hover" opacity="0.85" />

        {/* Planter right */}
        <rect x="446" y="278" width="38" height="56" rx="8" className="fill-primary" />
        <path d="M465 278c-16-10-20-30-8-42 12 8 14 26 8 42Z" className="fill-primary" opacity="0.8" />
        <path d="M465 278c16-12 18-32 6-44-12 10-12 28-6 44Z" className="fill-primary-hover" opacity="0.85" />
      </svg>
    </div>
  )
}
