# Homepage Plan — Aurelia Dental Clinic

## Goal
Build the public homepage and a sticky top navigation bar for the Aurelia Dental Clinic frontend. This is a frontend-only, first-pass public landing page.

## Scope (this task)
- Sticky public top navigation bar (visible on scroll and when switching public pages).
- Homepage with a PNG photo hero background showing a dentist cleaning a patient's teeth in an Aurelia Dental Clinic setting.
- Right-aligned public navigation with Home, About, Services, Dentists, Branches, Contact and a pill-shaped `Log In` button; no hamburger menu and no navbar `Book Appointment` button (the homepage hero still has its Book Appointment CTA).
- Use "Aurelia Dental Clinic" consistently across project files.

Out of scope for this task: full About/Branches/Services/Dentists/Gallery/Reviews/Contact pages, booking flow, backend/API changes, auth logic changes.

## Design Direction (per `DESIGN.md`)
- Style: modern, professional, clean, welcoming, trustworthy; generous spacing; no clutter.
- Palette tokens only (no hardcoded hex in components): primary `#0F766E` / hover `#115E59`, page `#F8FAFC`, surface `#FFFFFF`, ink `#0F172A`, ink-secondary `#475569`, borders `#E2E8F0` / `#64748B`.
- Font: Inter (already configured). Body 16px, small >= 14px. Semibold headings with clear hierarchy.
- Mobile-first, 4px spacing scale, 8px radius inputs/buttons, 12px radius cards, 44px min touch targets.
- One primary button per section. Visible focus states, keyboard support, WCAG 2.1 AA contrast, descriptive alt text, respect reduced-motion.

## Information Architecture / Layout
1. **Sticky top navigation (shared public layout)**
   - Position: `sticky top-0`, subtle primary-to-primary-hover gradient with a hairline `border-surface/10` bottom edge and drop shadow, high z-index so it stays above hero content. Minimalist premium touches: refined link tracking, a delicate vertical divider before Log In, and a softly shadowed pill button.
   - Left: Aurelia Dental Clinic brand (light-on-primary `BrandLogo` variant) linking to `/`.
   - Right-aligned navigation (always visible, no hamburger menu, no `Book Appointment` navbar button): Home (exact-match active), About, Services, Dentists, Branches, Contact and a white-background, pill-shaped (`rounded-full`, 40px tall) shadcn `Button` for `Log In`; wraps to additional right-aligned rows on narrow screens instead of using a dropdown.
   - Active route indication by font weight and text color only (no underline and no background darkening on hover/active). Full keyboard support and visible focus states.
   - Minimal smooth motion (opacity only, no translation or layout shift): navbar shadow deepens smoothly past 8px scroll, `html` uses `scroll-behavior: smooth`, below-the-fold home sections gently fade in once via `ScrollReveal`, and routed content (never the navbar) plays a 260ms `page-enter` fade with an instant pre-paint scroll-to-top (all disabled under `prefers-reduced-motion`).

2. **Homepage hero (above the fold)**
   - Full-width hero section with a PNG photo background (`/images/hero-dental-clinic.png`, dentist cleaning a patient's teeth in an Aurelia Dental Clinic). A dark/teal gradient overlay ensures text contrast (WCAG AA) over the photo.
   - Content (left-aligned on desktop, centered on small screens): eyebrow ("AURELIA DENTAL CLINIC", nudged down 12px via `mt-3`), secondary eyebrow ("YOUR SMILE, OUR PRIORITY"), main heading ("A healthier smile starts with the right care."), supporting copy ("Experience thoughtful dental care, modern treatments, and personalized service designed to keep every smile healthy and confident."), and location/hours lines ("Visit us at our clinics in Metro Manila." / "Open daily, 9:00 AM – 6:00 PM"), primary CTA "Book Appointment" and secondary CTA "Explore Services".
   - No bullet/trust row; hero fills the viewport below the sticky navbar (`min-h-[calc(100dvh-4rem)]`, matching the login page's full-screen sizing) with text positioned toward the top, and stacks responsively on mobile and tablet.

3. **Supporting sections (lightweight, same page)**
   - **Services preview**: small grid of key services (cards) with short descriptions and a "View all services" link.
   - **Why Aurelia**: 3 value cards (gentle care, modern clinic, easy booking across branches) — icons + text.
   - **Visit / CTA band**: calm teal-tinted band with branch/booking prompt and a single primary "Book Appointment" button.
   - **Footer**: clinic name, public links, contact placeholder, privacy/terms links, copyright.

## Components / Files (planned)
- `frontend/PLAN.md` — this plan.
- `frontend/src/shared/ui/PublicNavBar.tsx` — sticky, responsive public navbar with mobile menu and rightmost Log In button.
- `frontend/src/shared/layouts/PublicLayout.tsx` — public shell: renders `PublicNavBar` + `<Outlet />` + footer; used by public routes so navbar stays sticky across page switches.
- `frontend/src/features/public/HomePage.tsx` — homepage hero + supporting sections.
- `frontend/src/App.tsx` — route `/` to `PublicLayout`/`HomePage` (replace redirect-to-login); keep existing auth/dashboard routes.
- `frontend/src/index.css` — only if a small utility (e.g., hero overlay) is needed; prefer Tailwind utilities/theme tokens.
- `frontend/public/images/hero-dental-clinic.png` — hero background photo (PNG). If the real photo asset is not yet present, use the existing `frontend/src/assets/hero.png` as the imported hero image so the build works; swap to the final clinic photo when provided.

## Data / Behavior Notes
- No backend/API calls. No availability/pricing logic. Booking CTA links to the booking route (or a safe placeholder) — no booking status is implied.
- Nav "Log In" goes to `/login` (existing shared sign-in). "Book Appointment" goes to `/book-appointment` (route placeholder until booking is built).
- Image uses descriptive alt text; decorative overlay has no semantic role.
- Mobile menu closes on navigation and on Escape; focus is managed.

## Accessibility & Responsiveness
- Landmarks: `header`/`nav`, `main`, `footer`. One `h1` on homepage.
- Min 44px tap targets for all nav actions/buttons.
- Keyboard-operable mobile menu; visible focus rings (existing global focus style).
- Hero text contrast verified against overlay; status/meaning not color-only.
- Works mobile / tablet / desktop; no horizontal scroll.

## Verification
- `npm run lint` (frontend)
- `npm run build` (frontend, runs `tsc -b && vite build`)
- Manual smoke check: homepage renders, navbar sticky on scroll, mobile menu works, Log In links to `/login`, Book Appointment visible, hero image loads.

## Open / Confirm-Later Items
- Final hero photo asset: the exact "dentist cleaning patient teeth in Aurelia Dental Clinic" PNG should be placed at `frontend/public/images/hero-dental-clinic.png` (or replace the imported asset). Current implementation will use the best available local PNG asset.
- Booking route destination (`/book-appointment`) until the booking flow is implemented.
