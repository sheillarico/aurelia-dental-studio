# AURELIA Dental Clinic — Login & Authentication Plan and Progress Record

Last updated: 2027-01-02
Status: **Implemented and verified locally** (email/password login, social sign-in flow and onboarding logic, forgot/reset password, email verification, RBAC redirects, session security, responsive `/login` UI). Live third-party OAuth handshakes still need external credentials (see [Remaining Work](#9-remaining-work--known-limitations)).

**2027-01-02 UI update:** The left/top panel of `/login` now shows only `/images/login.png` (full-bleed `object-cover`). The wordmark, welcoming headline, description, bullet list, `Aurelia_Dental_Clinic.png` frame, and `StudioIllustration` fallback were removed per project owner request. The page is now viewport-bound (`h-dvh`, `overflow-hidden`) with the form panel scrolling internally so login never exceeds the screen height. The heading is `Log into your Account`, the login subtitle is `Log in to access your account and manage your dental appointments.`, the social note is `New to Aurelia Portal? Choose Google, Facebook, or Apple above to create or log in to your account.` (left-aligned), the email label is `Email Address`, and the primary button says `Log In`. Heading/button/input typography was reduced to `text-2xl`/`text-sm` while keeping the DESIGN.md 14px minimum for small text, and vertical spacing from `Welcome Back` through the Terms/Privacy nav uses Tailwind `1` (4px), with zero extra margin between the password field and Remember me row. A `Back` button sits at the top-left of the login form (returns to the previous in-app route, or Home `/` when opened directly). Social buttons are laid out in three columns with short provider labels and accessible `Continue with …` names, the Terms/Privacy line uses smaller `text-xs` (12px) text and wraps naturally, and the subtitle, Log In button and divider have a 16px bottom margin (`mb-4`) while the Email Address field, Remember me row and social buttons use `mb-2`; Email Address, Password, Log In and the divider also have a 12px top margin (`mt-3`), social buttons are 44px tall, and Forgot Password? is right-aligned on the Remember me row. The heading, subtitle, field labels and Remember me are left-aligned within the centered form column; the Back button remains at the top-left. The image panel is `h-32 sm:h-44` on mobile/tablet so the form fits more comfortably, and social labels are hidden only below 360px to avoid overflow. The browser tab title is `Login | Aurelia Dental Clinic`. Earlier checklist entries describing the old copy/sizes remain as historical records and are superseded by this update.

**2027-01-02 floating-label & QR panel update:** The `/login` email and password fields now use `FloatingLabelInput` (`src/shared/ui/FloatingLabelInput.tsx`) instead of separate labels above inputs: the `Email Address` and `Password` labels sit inside each field as placeholders with no `*`, hover highlights the border/background/label, and focus or a filled value animates the label upward to 12px in 200ms (Facebook-like timing, 48px max field height, 16px input text). The left/top panel now shows a grouped, vertically and horizontally centered block over full-bleed `login.png` with a `bg-ink/50` darkening layer (the group text is light so it stays legible): `Logged in on your phone?`, a static QR code (`/images/login-qr.svg`, encoding `XAXD-FGE-RSFR` with a white rounded background and top/bottom margins), `Scan the QR code with your phone’s camera and enter this code to log in.`, and `XAXD-FGE-RSFR` in bold; the group and its text have no background color. The `Manage your dental visits and account in one place.` subtitle was removed, `Forgot Password?` no longer underlines on hover, and the `Log In` button is pill-rounded. The former inline `By continuing, you agree to our Terms of Service and acknowledge our Privacy Policy` line is now a full-width bottom popup notification spanning both panels, with the X button left of the text, click-to-dismiss, and automatic 500ms fade-out starting at 5.5s (gone at 6s). Below the read-only, centered `BrandLogo size="xs"` (28px mark, 14px/12px text) sits a single-line 11px gray footer (`© 2027`, `Aurelia Portal Terms`, `Privacy Policy`, `Cookies Policy`, `Report a Problem`); the last two are plain text because no such pages exist yet. The QR code is a static display element only — no phone-login flow or backend endpoint was added.

**2027-01-02 shadcn/ui update:** Shared and page-level buttons, inputs, labels, checkboxes, alerts, separators and cards now use shadcn/ui primitives (`frontend/src/components/ui/`, `components.json`, `lucide-react`) mapped to the `DESIGN.md` tokens. The password visibility toggle is now an `Eye`/`EyeOff` icon button instead of `Show`/`Hide` text, with a neutral gray (`border-decorative/60`) hover background instead of green, while keeping its accessible label, `aria-pressed`, `aria-controls` and 44px touch target.

This file is the single source of truth for the login/authentication plan, what has been completed, how to run and configure it, and what was actually verified. Progress is recorded here — **no `PLAN.md` is used**. (`docs/TODO.md` was removed by the project owner and is intentionally not restored.)

Companion docs:
- `docs/api.md` — full API reference: routes, payloads, response/error codes, rate limits, OAuth redirects, CSRF/CORS, RBAC middleware.
- `docs/database.md` — full database reference: tables, columns, foreign keys, indexes, seed data, privacy notes.
- `AGENTS.md` (root) and `frontend/AGENTS.md` — project/agent rules updated to reflect `/login` and social-only registration.
- `frontend/DESIGN.md` — visual design tokens and accessibility rules.

---

## 1. Goal and Product Rules

Build **one shared sign-in experience** for all four clinic roles (Patient, Dentist, Staff, Owner) at `/login`, backed by real Laravel authentication and strict security rules.

### Agreed rules

1. **Single login page** at `/login` for everyone. No separate staff/owner/dentist login pages.
2. **Split-screen layout on desktop, stacked single column on tablet/mobile with branding above the form.**
   - Left / top branding panel: `/images/login.png` only (full-bleed clinic photo; replaced the earlier wordmark, headline, description, bullets, and SVG fallback on 2027-01-02).
   - Right / bottom form panel: login form plus social sign-in options.
3. **Exact form copy and controls:**
   - `h1` `Welcome Back`
   - Subtitle `Sign in to access your account and manage your dental appointments.`
   - Email input and password input with show/hide toggle.
   - `Forgot Password` link to `/forgot-password` (real password reset flow).
   - One primary `Sign In` button per section.
   - Friendly inline field validation (`aria-invalid`, `aria-describedby`, focus moved to first invalid field), loading state (`Signing in…` / disabled submit while busy) and friendly non-enumerating error banners.
   - Divider `OR CONTINUE WITH`.
   - Three directly accessible buttons with official inline SVG brand marks: `Continue with Google`, `Continue with Facebook`, `Continue with Apple` (labels exactly as specified; official multi-color Google mark, Facebook blue mark, monochrome Apple mark via `currentColor`).
   - Links to real Terms of Service (`/terms-of-service`) and Privacy Policy (`/privacy-policy`) pages — never dead `#` links.
4. **No public registration page, tab, button or endpoint.**
   - There is no `/register` page, no sign-up link on `/login`, and no `/api/auth/register` route.
   - **New patients register only via Google, Facebook or Apple social sign-in**, followed by `/onboarding` (full name, email, privacy notice acceptance checkbox), account creation as `role = patient`, automatic login via session cookie, and **email verification** (verification email sent immediately, resendable later, verified through a 60-minute signed link).
   - **Never auto-create duplicates or link social identities by matching email alone.** Linked identities are matched strictly by `(provider, provider_user_id)` in `social_accounts`. If a returning social identity's email already belongs to an unlinked `users` row, social login stops with `email_exists_link_required` and directs the user to sign in with email + password.
   - Social sign-in is for **patients only**: a linked identity belonging to a non-patient role (`staff`, `dentist`, `owner`) is rejected with `role_restricted`.
5. **Visual design & accessibility (`frontend/DESIGN.md`):**
   - Exact design tokens (`#0F766E` primary, `#115E59` primary-hover, `#F8FAFC` page, `#FFFFFF` surface, `#0F172A` ink, `#475569` ink-secondary, `#E2E8F0` border-decorative, `#64748B` border-input, `#15803D` success, `#B45309` warning, `#B91C1C` error). Token hex values live only in `frontend/src/index.css` `@theme` (plus favicon/`theme-color` meta and official brand hex inside social SVG icons) — **zero hardcoded hex values in components**.
   - Inter font loaded in `index.html` with system font fallback; body text 16px, all text ≥14px (no `text-xs` anywhere); semibold headings; `rounded-lg` inputs/buttons and `rounded-xl` cards; minimum 44px touch targets.
   - Labels above inputs; error text below inputs wired with `aria-describedby` and `aria-invalid`.
   - WCAG AA color contrast, visible 2px primary `:focus-visible` outlines, full keyboard operability (Tab order, Enter submit, Escape closes mobile menu), and `prefers-reduced-motion` support.
   - Status badges/feedback always pair color with text (icons/`Alert` titles and messages, not color alone). One-time banner query parameters are removed from the URL after being shown once and raw query strings are never echoed into the DOM (XSS-safe).
6. **Security & sessions:**
   - Laravel Sanctum **stateful cookie sessions** + CSRF protection (`HttpOnly` `aurelia-session` cookie, `SameSite=Lax`; JS-readable `XSRF-TOKEN` sent back as `X-XSRF-TOKEN`). Auth tokens are never stored in `localStorage`.
   - Laravel Socialite OAuth only runs against real configured credentials. Never fake unconfigured social login, never expose OAuth client secrets in frontend code. When a provider has no credentials configured, clicking its button performs the real `/auth/{provider}/redirect` request, which redirects back to `/login` with a friendly `provider_not_configured` banner.
   - Role-based access control (Patient / Dentist / Staff / Owner) with role-home redirects and safe, scoped post-login redirect targets (no open redirects, no cross-role deep links, no health details in URLs).
   - Deactivated accounts (`is_active = false`) cannot log in and have their sessions terminated. Password reset revokes all sessions for that account and rotates `remember_token`.

---

## 2. Architecture and Key Decisions

### 2.1 Packages added (kept minimal)

| Side | Package | Version installed | Why |
|---|---|---|---|
| Backend | `laravel/sanctum` | `4.5.0` | First-party stateful SPA cookie sessions + CSRF (`config/sanctum.php` published; no personal access tokens used). |
| Backend | `laravel/socialite` | `5.33.0` | Official OAuth 2 / OIDC client for Google and Facebook (and Apple once its driver package is installed). |
| Frontend | `react-router-dom` | `^7.18.8` | Client routing, protected routes, role redirects, navigation state. |
| Frontend | `tailwindcss` + `@tailwindcss/vite` | `^4.3.5` | Utility styling with `@theme` design tokens from `DESIGN.md`. |
| Frontend | shadcn/ui deps (`class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, `@radix-ui/react-slot`, `@radix-ui/react-label`, `@radix-ui/react-checkbox`, `@radix-ui/react-separator`) | installed 2027-01-02 | shadcn/ui component primitives and icons for buttons, inputs, labels, checkboxes, alerts, separators and cards (see §4). |

Intentionally **not** added (no unnecessary dependencies): axios (native `fetch` with a small typed wrapper is enough), React Hook Form / Zod / TanStack Query, Vitest (not requested; PHPUnit + browser CDP E2E cover verification), and `socialiteproviders/apple` (requires explicit approval before adding a third-party Socialite driver — `SocialAuthService` cleanly reports Apple unsupported until that class exists). Official social brand marks remain inline SVGs (`SocialIcons.tsx`) because Lucide has no official provider logos.

### 2.2 Session & CSRF model

- `$middleware->statefulApi()` is enabled in `backend/bootstrap/app.php`. Requests whose `Origin` or `Referer` matches `SANCTUM_STATEFUL_DOMAINS` (`localhost:5173,127.0.0.1:5173,localhost` locally) run Laravel's session and CSRF middleware on `/api/*` routes.
- Browser flows on `http://localhost:5173` hit same-origin relative URLs (`/api/...`, `/sanctum/csrf-cookie`, `/auth/...`). `frontend/vite.config.ts` proxies `/api`, `/sanctum` and `/auth` to `http://localhost:8000` with **`changeOrigin: false`** so Laravel sees the real `localhost:5173` Origin and `Host` handling stays consistent.
- Cookies: `aurelia-session` is `HttpOnly`, `SameSite=Lax`, host-only (`SESSION_DOMAIN=null`); `XSRF-TOKEN` is readable by JS and sent as `X-XSRF-TOKEN`.
- `frontend/src/shared/api/client.ts` (`apiFetch`) sends `credentials: 'include'`, ensures a CSRF cookie before mutating requests, attaches `X-XSRF-TOKEN` from `src/shared/api/csrf.ts` (which deduplicates concurrent CSRF requests and URL-decodes the cookie once), and **retries once on HTTP 419** with a fresh CSRF cookie. Typed `ApiError` carries `status`, `code`, `fieldErrors`, `retryAfter` and `redirectTo`.
- Session IDs are **regenerated on login, OAuth callback login and onboarding completion** (session fixation protection), and `remember_token` + all DB `sessions` rows for the user are rotated/deleted on password reset and account deactivation.

### 2.3 Why named rate limiters are used everywhere

Laravel's bare `throttle:N,1` generates its bucket key from only the **user ID** (when authenticated) or **`domain|ip`** (when guest) — **not the route or the limit value**. That causes unrelated endpoints with the same `N` (or same guest IP) to share one counter: for example `/api/auth/me` polling can exhaust `/api/auth/logout`, and checking `/api/auth/providers` can exhaust `/api/auth/forgot-password`.

We therefore defined **11 named `RateLimiter::for(...)` limiters** in `AppServiceProvider` with explicit, distinct `->by('<scope>|...')` keys, applied via `throttle:<name>` (see table in §5.3). `RouteThrottleIsolationTest.php` and browser E2E both verify isolation.

On top of route throttling, `AuthService` adds a **failed-password-only** limiter: 5 failures per `sha1(email|ip)` and 30 failures per `sha1(ip)` per 60 seconds. Counters increment only on failed credential checks (unknown email, wrong password, or social-only `password = null`) and are cleared on successful login. Tripping it returns `429 too_many_attempts` with `Retry-After`.

### 2.4 Non-enumeration and timing safety

- Unknown email, wrong password and `password = null` social-only accounts all return the exact same **`422` body**: `{"message": "These credentials do not match our records.", "code": "invalid_credentials"}`. A precomputed dummy bcrypt hash (`DUMMY_HASH` in `AuthService`) is checked when no hash exists so response timing does not trivially reveal account existence.
- `account_deactivated` (`403`) is returned **only after** the password itself was verified correct.
- `POST /api/auth/forgot-password` always returns `200` with `"If an account exists for that email, a password reset link has been sent."` whether or not the account exists. Laravel's password broker still throttles real reset emails to 1 per 60 seconds per email (stored in `password_reset_tokens.created_at`) without changing the public response.
- `audit_logs.context` records only categorical values (`outcome`, `status`, `provider`, `role`, `method`, `stage`) — never passwords, tokens, cookies, failed-login email addresses, or health/visit reasons. For `auth.login_failed`, `outcome` is `unknown_email` or `invalid_password` and `user_id` is set only when a matching user record existed (null for unknown email).

### 2.5 Social onboarding and identity linking rules

1. Browser navigates to `GET /auth/{provider}/redirect?redirect=...` (full-page navigation in the `web` middleware group so OAuth `state` lives in the server-side session). Any intended `redirect` is sanitized by `App\Support\RedirectTarget::sanitize()` and stored in session key `auth.social_intended_redirect`.
2. `GET /auth/{provider}/callback` exchanges the code via Socialite, then:
   - Looks up `social_accounts` by `(provider, provider_user_id)` (with `lockForUpdate` at write time).
   - If linked: requires linked user `role = patient` and `is_active = true`, logs them into the `web` guard (no remember cookie), regenerates session, and redirects to `RedirectTarget::forRole($intended, $user->role)` on `FRONTEND_URL`.
   - If **not** linked but `provider_email` matches an existing `users.email`: redirects to `/login?social_error=email_exists_link_required&provider=...` and audits `auth.social_link_required`. **No auto-linking and no duplicate user.**
   - If **not** linked and email is new (or provider returned no email): regenerates session and stores `auth.pending_social` (`provider`, `provider_user_id`, `provider_email`, `name`, `redirect`) in the server-side session and redirects to `{FRONTEND_URL}/onboarding`. **No `users` row is created at this point.**
3. `/onboarding` fetches prefill from `GET /api/auth/onboarding` (session-backed; never trusts client-supplied `provider` or `provider_user_id`, and never exposes `provider_user_id` to JS). User confirms/edits `name` and `email` and checks the required privacy notice acceptance.
4. `POST /api/auth/onboarding` validates `name` (required, ≤255), `email` (required, valid, unique in `users`), and `privacy_notice_accepted` (`accepted`). Inside a DB transaction it creates `users` (`password = null`, `role = patient`, `privacy_accepted_at = now()`, `is_active = true`) and `social_accounts`, clears `auth.pending_social`, logs the user in (`web` guard, session regenerated), sends the verification email, and returns **201** `{user, redirect_to}` (`redirect_to` = `/my/appointments` or a safe `/my/...` intended target).
5. Social-only patients have `password = null`. They can optionally set a password later through the normal **Forgot Password** flow (`test_social_only_user_can_set_first_password_via_reset_flow` verifies this).

### 2.6 Redirect scoping (`App\Support\RedirectTarget` mirrored in `src/features/auth/rbac.ts`)

- `RedirectTarget::sanitize` accepts only strings up to 2048 chars starting with a single `/` (never `//`), rejects backslashes, control characters/whitespace, and encoded traversal tricks (`%2f`, `%5c`, `%00`, `%2e` case-insensitive), parses and normalizes `.`/`..` path segments (rejecting traversal above root), and keeps **only** query parameters in `['branch', 'service', 'dentist', 'date', 'time', 'step']` (values ≤100 chars).
- `RedirectTarget::forRole` allows public pages `/`, `/privacy-policy`, `/terms-of-service`, or paths within the user's role prefix (`/my` for patient, `/dentist` for dentist, `/staff` for staff, `/owner` for owner). Anything else falls back to the role home path:
  - Patient → `/my/appointments`
  - Dentist → `/dentist/schedule`
  - Staff → `/staff`
  - Owner → `/owner`
- `LoginPage` chooses its intended target as `?redirect=` query param first, then router `location.state.from` (set by `ProtectedRoute` for intended pages), then calls `resolvePostAuthTarget(user, intendedTarget, result.redirect_to)` (which falls back to the API's `redirect_to` role home when `intendedTarget` is absent or disallowed, and always scopes to the user's role). An already-authenticated visitor hitting `/login` is also immediately `<Navigate>`d to `resolvePostAuthTarget(user, intendedTarget)`. Off-origin URLs (`https://evil...`, `//evil...`) are never followed.

### 2.7 Environment gotchas discovered and solved

1. **`php artisan serve` drops container `DB_*` environment variables.**
   Laravel's `ServeCommand` starts `php -S` with an environment array containing only `APP_ENV` (plus existing `.env` values). Docker Compose injects `DB_HOST`, `DB_DATABASE`, etc. into the container's OS environment, but those do not reach the `php -S` child process, causing `artisan serve` to fall back to `127.0.0.1:3306` and fail with SQLSTATE[HY000] `[2002] Connection refused`.
   - **Fix:** `backend/.env` (gitignored) and `backend/.env.example` explicitly set `DB_CONNECTION=mysql`, `DB_HOST=mysql`, `DB_PORT=3306`, `DB_DATABASE=aurelia`, `DB_USERNAME=aurelia`, `DB_PASSWORD=aurelia_dev_password` so `.env` takes precedence for `php artisan serve` inside the `aurelia-backend` container. On the host, tests use sqlite `:memory:` and do not depend on these values.
2. **Docker OS env overrides PHPUnit `<env>` values unless `force="true"` is set on both `<env>` and `<server>`.**
   `docker-compose.yml` injects `DB_CONNECTION=mysql` and `DB_DATABASE=aurelia` into the container's OS environment (`$_SERVER` and `getenv()`), which Laravel reads before `.env` or plain `phpunit.xml` `<env>` entries.
   - **Fix in `phpunit.xml`:** `<env>` **and** `<server>` entries with `force="true"` for `APP_ENV=testing`, `DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:`, `DB_URL=""`, `CACHE_STORE=array`, `SESSION_DRIVER=database`, `MAIL_MAILER=array`, `QUEUE_CONNECTION=sync` and blank `GOOGLE_*`/`FACEBOOK_*`/`APPLE_*` OAuth vars. Sessions are therefore genuinely persisted in the sqlite `sessions` table during tests, while rate-limit counters use the in-memory `array` cache store. `BCRYPT_ROUNDS=4` keeps hashing fast in tests.
   - **Belt-and-suspenders guard in `tests/TestCase.php`:** forces `putenv()`, `$_ENV` and `$_SERVER` values for `APP_ENV=testing`, `DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:`, `DB_URL=""`, `CACHE_STORE=array`, `SESSION_DRIVER=database` before `parent::setUp()` runs (before `RefreshDatabase` can touch a DB), then **throws `RuntimeException` if the booted config is not `sqlite` + `:memory:`**. `TestCase` also forgets cached auth guards and session drivers between simulated HTTP calls (so one test method behaves like separate browser requests), maintains a cookie jar with credentials, and provides `stateful()` headers (`Origin: http://localhost:5173`, `Referer: http://localhost:5173/login`, `Accept: application/json`) so Sanctum's stateful + CSRF middleware executes in feature tests just like a real browser.

---

## 3. What Task Is Completed

Each item below is recorded as complete **only** because it is implemented and its tests/verification have passed. External-input dependencies are called out explicitly rather than marked as working when they are not.

### 3.1 Login page layout and visual design

- [x] Shared `/login` route for Patient, Dentist, Staff and Owner (`frontend/src/features/auth/LoginPage.tsx`, routed in `frontend/src/App.tsx`).
- [x] Split-screen desktop layout (`lg:grid lg:grid-cols-2`) and single-column stacked layout on tablet/mobile with **branding panel first in DOM** so it renders above the form without CSS order hacks.
- [x] Branding panel has `BrandLogo` (`AURELIA` + `Dental Clinic` wordmark), welcoming headline (`Gentle, modern dental care that feels personal.`), short welcoming clinic description, and clinic image element pointing to `/images/Aurelia_Dental_Clinic.png` (`alt="AURELIA Dental Clinic welcoming clinic interior"`).
- [x] **Image fallback for missing asset:** `Aurelia_Dental_Clinic.png` was not present in the repository or workspace. `LoginPage` requests the real file and, on `onError`, swaps to `StudioIllustration` (a custom inline SVG clinic illustration using design tokens). Dropping the file into `frontend/public/images/Aurelia_Dental_Clinic.png` automatically displays it — **both states verified in real Chrome E2E**.
- [x] Exact form copy: `Welcome Back`, `Sign in to access your account and manage your dental appointments.`, `Forgot Password`, primary `Sign In` (one primary button in the form section), `OR CONTINUE WITH` divider, and `Continue with Google` / `Continue with Facebook` / `Continue with Apple` with official inline SVG icons rendered directly in the DOM (`src/shared/ui/SocialIcons.tsx`).
- [x] Terms of Service link → `/terms-of-service` (`TermsOfServicePage.tsx`) and Privacy Policy link → `/privacy-policy` (`PrivacyPolicyPage.tsx`) — real, working pages with baseline RA 10173-oriented content.
- [x] **No registration UI or endpoint:** verified in Chrome E2E that `/login` contains no `Sign up`/`Register` controls or links, and `LoginTest::test_no_public_manual_registration_endpoint_exists` covers the backend. Re-confirmed live via `curl.exe` on 2027-01-01: `POST http://localhost:8000/api/auth/register` returns **HTTP 404** `{"message":"The requested resource was not found.","code":"not_found"}`. Visiting `/register` on the SPA matches the `*` route and renders `NotFoundPage`.
- [x] `DESIGN.md` compliance verified by computed styles in Chrome: primary `rgb(15, 118, 110)` (`#0F766E`), primary-hover `#115E59` token, page `#F8FAFC`, white `rgb(255, 255, 255)` surface, ink `#0F172A`, input border `rgb(100, 116, 139)` (`#64748B`), decorative border `#E2E8F0`, Inter 16px body, semibold (600) `h1`, 8px (`rounded-lg`) button radius, 14px+ font sizes everywhere (minimum measured 14px), ≥44px touch targets, zero horizontal overflow at desktop (1440px), tablet (768px) and mobile (375px) widths, and zero hardcoded hex in component files.

### 3.2 Email/password login, errors, loading and session security

- [x] `POST /api/auth/login` validates and normalizes email (`trim` + lowercase), verifies bcrypt password, enforces `is_active`, creates Sanctum stateful session (`Auth::guard('web')->login`), regenerates session ID, supports `remember` (optional boolean), and returns `{user, redirect_to}`.
- [x] Non-enumerating `422 invalid_credentials` for unknown email, wrong password and social-only `password = null` accounts — verified via HTTP and rendered UI banner in both PHPUnit and real Chrome.
- [x] Deactivated accounts: `403 account_deactivated` on login (only after correct password); `EnsureAccountIsActive` (`active` middleware) returns `401 account_deactivated` and destroys the active session if a logged-in account is deactivated.
- [x] Friendly frontend states: field validation with `aria-invalid`, `aria-describedby` and focus on first invalid field; password show/hide toggle (`aria-pressed`/accessible label); `Signing in…` loading state disabling buttons; alert banners with `role="alert"`/`role="status"`.
- [x] Sanctum cookies verified in Chrome: `aurelia-session` is `HttpOnly` and `SameSite=Lax`, `XSRF-TOKEN` present, session cookie value never accessible to `document.cookie`.
- [x] CSRF verified in Chrome: missing/forged CSRF token returns `419`; cross-site POST without token returns `419`; valid `X-XSRF-TOKEN` passes CSRF (returns `422 invalid_credentials` for bad credentials). Untrusted `Origin` does not authenticate session cookies (`401` on `/api/auth/me` and `/api/auth/logout`) and receives no `Access-Control-Allow-Origin` header.
- [x] Logout (`POST /api/auth/logout`) invalidates session, rotates CSRF token, writes audit row; verified in Chrome that subsequent `/api/auth/me` returns `401`.

### 3.3 Forgot and reset password

- [x] `/forgot-password` page (`ForgotPasswordPage.tsx`) posts to `/api/auth/forgot-password`, which always returns the same generic `200` message for existing and unknown emails and sends `ResetPassword` notification only for real accounts.
- [x] Reset URLs built to `{FRONTEND_URL}/reset-password?token=...&email=...` (`ResetPassword::createUrlUsing` in `AppServiceProvider`). Tokens are broker-hashed, single-use, expire after 60 minutes, and are throttled to 1 per 60 seconds per email.
- [x] `/reset-password` page (`ResetPasswordPage.tsx`) reads `token` and `email` from URL query (never puts password in URL), validates confirmation and strength (`Password::min(10)->letters()->numbers()`, i.e. ≥10 chars with at least one letter and one number), and posts to `/api/auth/reset-password`.
- [x] Successful reset hashes the new password, rotates `remember_token`, deletes all `sessions` rows for that user, fires `PasswordReset`, audits `auth.password_reset_succeeded`, and (from the frontend page) redirects to `/login?reset=1` showing the `Password reset complete` banner without auto-login. Old password is rejected afterwards; new password logs in. All of this was tested end-to-end in real Chrome using the real email written to `laravel.log`.

### 3.4 Social sign-in (Google, Facebook, Apple) and onboarding

- [x] `/auth/{provider}/redirect` and `/auth/{provider}/callback` routes (restricted to `google`, `facebook`, `apple`) using Socialite with session-backed OAuth `state`.
- [x] Honest unconfigured-provider handling: buttons on `/login` are always enabled and accessible and navigate to `/auth/{provider}/redirect?redirect=...`. With no server credentials configured, the backend 302-redirects back to `/login?social_error=provider_not_configured&provider={p}`, where `socialErrors.ts` maps the code to a friendly, provider-specific banner (`{Provider} sign-in is not available yet`) and `LoginPage` strips one-time query params with `replace: true`. XSS attempt via `social_error` query string is never echoed into HTML. Verified in real Chrome for all three providers.
- [x] Identity keyed strictly by `(provider, provider_user_id)` with unique DB index on `social_accounts`; never matches or links by email alone (`email_exists_link_required` flow); never creates duplicate users on race conditions (DB transaction, `lockForUpdate`, unique constraint violation catch for SQLSTATE `23000`/`23505`).
- [x] Social login restricted to `patient` role (`role_restricted` for staff/dentist/owner links); inactive users blocked (`account_deactivated`); `InvalidStateException` → `invalid_state`; provider/user-cancel errors → `access_denied` or `oauth_failed`. Covered by `SocialAuthTest` with `Socialite::fake` (unit/feature level). **Not yet run against live Google/Facebook/Apple developer apps** (credentials absent — see Remaining Work).
- [x] Apple support detection checks both config credentials and `class_exists('SocialiteProviders\\Apple\\Provider')`, so Apple is reported unsupported and never fatals until `socialiteproviders/apple` is installed.

### 3.5 Social-only onboarding and email verification

- [x] `/onboarding` page (`OnboardingPage.tsx`) fetches session-backed prefill (`GET /api/auth/onboarding`), lets user edit name/email, requires privacy notice checkbox (`privacy_notice_accepted`), shows friendly expired-session UI (`onboarding_session_expired` — verified in Chrome when visiting `/onboarding` with no pending session), supports cancel (`POST /api/auth/onboarding/cancel`) and retry with a provider, and handles `409 already_authenticated` when a user is already signed in.
- [x] Successful `POST /api/auth/onboarding` returns `201` `{user, redirect_to}` with `password = null`, `role = patient`, `privacy_accepted_at` recorded, session logged in, and verification email sent.
- [x] Email verification via `MustVerifyEmail` + `VerifyEmail::createUrlUsing` generating a **60-minute** Laravel signed URL to `verification.verify` (`GET /api/auth/verify-email/{id}/{hash}`) with `sha1(email)` hash.
  - Tampered/expired signature → browser redirect to `/login?verification_error=1` showing `Verification link invalid or expired` banner (or `403 invalid_signature` for JSON; mismatched hash with valid signature → `403 invalid_verification_link` for JSON or `/login?verification_error=1` for browsers).
  - Valid link for guest → marks `email_verified_at` in DB, audits `auth.email_verified`, redirects to `/login?verified=1` (`Email verified` banner). **Verification never logs a guest in.**
  - Valid link while logged in as that user → redirects to `/my/appointments?verified=1`, shows `Email address verified` confirmation on the dashboard and removes the unverified-email warning.
  - Unverified patients on `/my/appointments` see a warning alert and a working **Resend verification email** button (`POST /api/auth/email/verification-notification`, throttled 6/min). All verified in real Chrome.

### 3.6 RBAC, role dashboards and scoped navigation

- [x] `App\Enums\UserRole` enum (`patient`, `dentist`, `staff`, `owner`) with `homePath()` and `prefix()`; `role` column on `users` cast to enum.
- [x] Middleware aliases `active` (`EnsureAccountIsActive`) and `role` (`EnsureUserHasRole`); `UserPolicy` registered (`viewOwn`, `updateOwnLoginProfile`, `manageStaff`, `accessBranch`); `User::canAccessBranch()` enforces owner = all branches, staff = assigned `branch_id`, dentist = `branch_dentist` pivot branches, patient = none for staff operations. `role`, `branch_id`, `is_active` excluded from mass assignment (`#[Fillable]`).
- [x] Frontend `AuthProvider` / `useAuth` bootstraps session from `/api/auth/me`, exposes `login`, `logout`, `refreshUser`, `completeOnboarding`, and guards routes via `ProtectedRoute` (`allowedRoles`). Dashboards are lazy-loaded (`React.lazy` + `Suspense`).
- [x] Role-home redirects and intended-URL return verified in Chrome: guest visiting `/owner` → `/login`, owner signs in → lands on `/owner`; cross-role dashboard URLs bounce to the user's own home; open-redirect attempts (`https://evil.example.com/phish`, `//evil.example.com`, cross-role `/owner` from a patient) fall back to `/my/appointments`; allowlisted query `?branch=1` preserved while non-allowlisted params are stripped.
- [x] Role-tailored shells (`DashboardLayout.tsx`):
  - Patient: simple top navigation (no admin/sidebar clutter).
  - Dentist: sidebar showing schedule and **both assigned branches** (verified `Aurelia Test Branch — Makati` and `Aurelia Test Branch — Quezon City`), collapsible on mobile (`aria-expanded`, Escape key closes menu — verified with trusted CDP key events).
  - Staff: branch-scoped shell showing assigned branch name, `Assigned branch` label and a text+color role badge (`Staff`).
  - Owner: owner navigation and scope. (These dashboards are intentional lightweight shells for auth landing/navigation, not the future booking/records modules.)

### 3.7 Documentation and instruction files

- [x] `LOGIN.md` (this file) contains the plan, completed tasks, setup guide and verification results — no `PLAN.md` was created.
- [x] `docs/api.md` and `docs/database.md` created with exact endpoints, codes, rate limits and verified MySQL/migration schema.
- [x] Root `AGENTS.md` updated with **targeted edits only** (preserving all of the user's uncommitted changes, Section 13 report format and lack of trailing newline): fixed `backend/AGENTS.md` → `backend/AGENT.md`, removed stale `docs/TODO.md` references, clarified PHP/Composer/Artisan run in `aurelia-backend` while Node/npm run on the host in `frontend/`, and documented the `/login` single shared sign-in + social-only registration policy.
- [x] `frontend/AGENTS.md` Section 5 updated with `/login`, CSRF client, `ProtectedRoute`/`rbac.ts` and social error handling conventions.
- [x] `backend/CLAUDE.md` / `backend/AGENT.md` Laravel Boost instruction blocks were **not** followed and **not** modified (Boost is not installed; not part of project requirements).

---

## 4. Application Routes and Screens

All frontend routes are registered in `frontend/src/App.tsx` and wrapped in `ErrorBoundary`, `AuthProvider` and `BrowserRouter`.

| URL | Component | Access | Purpose |
|---|---|---|---|
| `/login` | `LoginPage` | Public (redirects to role home if already signed in) | Shared sign-in form + social buttons, one-time banners |
| `/forgot-password` | `ForgotPasswordPage` | Public | Request password reset email (generic confirmation) |
| `/reset-password` | `ResetPasswordPage` | Public (uses `token`, `email` query params) | Set new password; on success navigate to `/login?reset=1` |
| `/onboarding` | `OnboardingPage` | Pending social session only | Complete name, email, privacy notice → creates patient account (201) |
| `/privacy-policy` | `PrivacyPolicyPage` | Public | Privacy notice (linked from login, onboarding and footer) |
| `/terms-of-service` | `TermsOfServicePage` | Public | Terms of service (linked from login) |
| `/my/appointments` | `dashboards/MyAppointmentsPage` (lazy) | `patient` | Patient landing shell, email verification status + resend, logout |
| `/dentist/schedule` | `dashboards/MySchedulePage` (lazy) | `dentist` | Dentist landing shell with assigned branches, logout |
| `/staff` | `dashboards/StaffDashboardPage` (lazy) | `staff` | Staff landing shell showing assigned branch, logout |
| `/owner` | `dashboards/OwnerDashboardPage` (lazy) | `owner` | Owner landing shell, logout |
| `*` (other paths, incl. `/register`) | `NotFoundPage` | Any | Friendly 404 page with link back to sign in or role home |

Shared UI primitives used across these screens (`frontend/src/shared/`), built on **shadcn/ui** components in `frontend/src/components/ui/` (configured by `frontend/components.json`, `@/*` → `src/*`, `cn()` in `frontend/src/lib/utils.ts`) with semantic tokens mapped to the `DESIGN.md` palette in `frontend/src/index.css`:
- `components/ui/button.tsx`, `input.tsx`, `label.tsx`, `checkbox.tsx`, `alert.tsx`, `separator.tsx`, `card.tsx` — standard shadcn/ui (Radix + CVA + Tailwind) primitives, ≥44px touch targets, 8px control radius, 12px card radius, no hardcoded hex.
- `layouts/AuthCardLayout.tsx` — centered shadcn `Card` shell for forgot/reset/onboarding/legal/404 screens.
- `ui/BrandLogo.tsx` — AURELIA wordmark lockup.
- `ui/Button.tsx` — thin wrapper over shadcn `Button` adding `isLoading` (Lucide `LoaderCircle` spinner) and `fullWidth`.
- `ui/TextInput.tsx` and `ui/PasswordInput.tsx` — shadcn `Label` + `Input`, labels above inputs, `aria-describedby`/`aria-invalid` error text below, `#64748B` input border; `PasswordInput` uses a shadcn icon button with Lucide `Eye`/`EyeOff` icons instead of "Show"/"Hide" text (`aria-label`, `aria-pressed`, `aria-controls`, 44×44px target). `/login` instead uses `ui/FloatingLabelInput.tsx`, which keeps the same `aria-describedby`/`aria-invalid` error wiring and Lucide `Eye`/`EyeOff` toggle while placing the label inside the field.
- `ui/Alert.tsx` — wrapper over shadcn `Alert`/`AlertTitle`/`AlertDescription` with success/warning/error/info variants (Lucide icons + title + message); `role="alert"` for errors, `role="status"` otherwise.
- `ui/SocialIcons.tsx` — inline official SVG marks (`GoogleIcon`, `FacebookIcon`, `AppleIcon`). Brand hex colors are used only inside SVG `fill` attributes.
- `ui/ErrorBoundary.tsx`, `ui/FullPageLoader.tsx` — runtime error boundary and full-page loading state while session bootstrap is in progress.

Login also uses shadcn `Button`, `Checkbox`, `Label` and `Separator` directly (Back arrow via Lucide `ArrowLeft`, social buttons via `Button variant="outline"`), and the public navbar, dashboards, onboarding and footer CTAs use shadcn `Button asChild` where links act as buttons. The login form panel uses a subtle token-based white-to-`brand-panel` gradient with two soft blurred decorative glows (`brand-decorative`, `primary-soft`), keeping the form spacing and viewport-bound scrolling unchanged.

---

## 5. Backend Endpoints, Database and Rate Limits (Summary)

See `docs/api.md` and `docs/database.md` for full request/response examples and column definitions.

### 5.1 `/api/auth/*` endpoints (`backend/routes/api.php`)

| Method & path | Middleware / throttle | Success response |
|---|---|---|
| `POST /api/auth/login` | `throttle:auth-login` (+ failure limiter) | `200 {user, redirect_to}` |
| `POST /api/auth/forgot-password` | `throttle:auth-forgot-password` (+ 60s/email broker throttle) | `200 {message}` (generic always) |
| `POST /api/auth/reset-password` | `throttle:auth-reset-password` | `200 {message}` (revokes all user sessions) |
| `GET /api/auth/providers` | `throttle:auth-providers` | `200 {providers: {google, facebook, apple}}` booleans |
| `GET /api/auth/verify-email/{id}/{hash}` | `signed`, `throttle:auth-verify-email` (route name `verification.verify`) | `200 {message}` JSON or 302 to `/login?verified=1` / `/my/appointments?verified=1` |
| `GET /api/auth/onboarding` | `throttle:auth-onboarding` | `200 {onboarding: {provider, name, email}}` or `409 already_authenticated` |
| `POST /api/auth/onboarding` | `throttle:auth-onboarding` | `201 {user, redirect_to}` |
| `POST /api/auth/onboarding/cancel` | `throttle:auth-onboarding` | `200 {message}` |
| `GET /api/auth/me` | `auth:sanctum`, `active`, `throttle:auth-me` | `200 {user, redirect_to}` |
| `POST /api/auth/logout` | `auth:sanctum`, `active`, `throttle:auth-logout` | `200 {message: "Logged out."}` |
| `POST /api/auth/email/verification-notification` | `auth:sanctum`, `active`, `throttle:auth-email-verification` (route name `verification.send`) | `200 {message}` |

There is deliberately **no** `POST /api/auth/register`.

### 5.2 Browser OAuth routes (`backend/routes/web.php`, `web` group)

- `GET /auth/{provider}/redirect` (route `social.redirect`, `throttle:social-oauth-redirect`)
- `GET /auth/{provider}/callback` (route `social.callback`, `throttle:social-oauth-callback`)
- `{provider}` ∈ `{google, facebook, apple}`. Both return 302 redirects only (to provider or back to `FRONTEND_URL`), never JSON errors or stack traces.

### 5.3 Named rate limiters (`AppServiceProvider`)

All are 1-minute windows:

| Name | Limit | `by(...)` key |
|---|---|---|
| `auth-providers` | 60/min | `providers\|<ip>` |
| `auth-login` | 10/min | `login\|<ip>` |
| `auth-forgot-password` | 5/min | `forgot-password\|<ip>` |
| `auth-reset-password` | 10/min | `reset-password\|<ip>` |
| `auth-verify-email` | 6/min | `verify-email\|<ip>` |
| `auth-me` | 60/min | `me\|<user_id or ip>` |
| `auth-logout` | 30/min | `logout\|<user_id or ip>` |
| `auth-onboarding` | 20/min | `onboarding\|<user_id or ip>` (shared by the 3 onboarding routes) |
| `auth-email-verification` | 6/min | `email-verification\|<user_id or ip>` |
| `social-oauth-redirect` | 20/min | `social-redirect\|<ip>` |
| `social-oauth-callback` | 20/min | `social-callback\|<ip>` |

Plus `AuthService` failed-login limiter: 5 failures per `email|ip` and 30 per `ip` per 60s (`login:<sha1>` and `login-ip:<sha1>` cache keys in the `array`/`database` cache store). Route limiter 429s render with message `Too many attempts. Please try again later.`; login failure limiter 429s render `Too many attempts. Please wait a moment and try again.`. Both use code `too_many_attempts` and include `Retry-After` (exposed to browser JS via CORS `exposed_headers`).

### 5.4 Database tables (MySQL `aurelia`)

All 8 migrations are applied in local MySQL (`php artisan migrate:status` verified: batch 1, all `Ran`):

1. `0001_01_01_000000_create_users_table.php` → `users`, `password_reset_tokens`, `sessions`
2. `0001_01_01_000001_create_cache_table.php` → `cache`, `cache_locks`
3. `0001_01_01_000002_create_jobs_table.php` → `jobs`, `job_batches`, `failed_jobs`
4. `2027_01_01_000001_create_branches_table.php` → `branches`
5. `2027_01_01_000002_add_auth_fields_to_users_table.php` → adds `role` (indexed varchar(32), default `patient`), `phone` (nullable varchar(32)), `branch_id` (nullable FK → `branches.id` ON DELETE RESTRICT), `is_active` (indexed boolean, default true), `privacy_accepted_at` (nullable timestamp), and makes `password` nullable
6. `2027_01_01_000003_create_branch_dentist_table.php` → `branch_dentist` (unique `(branch_id, user_id)`, cascade FKs)
7. `2027_01_01_000004_create_social_accounts_table.php` → `social_accounts` (unique `(provider, provider_user_id)`, `provider_user_id` varchar(191), nullable `provider_email`, `user_id` FK cascade; no OAuth token columns)
8. `2027_01_01_000005_create_audit_logs_table.php` → `audit_logs` (append-only via Eloquent model hooks, nullable `user_id` FK `nullOnDelete`, `event` indexed varchar(64), `ip_address` varchar(45), `user_agent` varchar(512), `context` json, `created_at` only — no `updated_at`)

Notable design points:
- No `personal_access_tokens` table (Sanctum cookie sessions only).
- No `city` column on `branches` (columns are `id`, `name`, `address`, `is_active`, timestamps).
- `sessions` uses `SESSION_DRIVER=database` so password reset and deactivation can revoke sessions by `user_id` with a single delete query.

---

## 6. Local Development Setup and Operations Guide

### 6.1 Infrastructure topology

From `docker-compose.yml`:
- `backend` service → container `aurelia-backend`, binds `./backend` to `/var/www/html`, publishes **`8000:8000`**. Runs PHP/Laravel (via `php artisan serve` — check with `docker compose ps`).
- `mysql` service → container `aurelia-mysql`, MySQL 8.0, database `aurelia`, user `aurelia` (password `aurelia_dev_password`), publishes host **`3307` → container `3306`**. Inside Docker network the host is `mysql:3306`.
- Frontend Vite dev server runs **on the host** (the backend container has **no Node runtime**), on `http://localhost:5173` (`strictPort: true`).

### 6.2 Where to run commands (important)

- **PHP, Composer, Artisan, Pint, PHPUnit:** inside `aurelia-backend`:
  - `docker compose exec backend php artisan ...` (from repo root), or
  - `docker exec -w /var/www/html aurelia-backend php artisan ...`
  - If running Composer from host PowerShell is needed, use `docker exec -w /var/www/html aurelia-backend composer ...` (if Composer is in the image) or run it via the project's usual PHP setup — do not assume `php`/`composer` exist on the Windows host PATH.
- **Node, npm, ESLint, TypeScript, Vite:** on the Windows host in `C:\Users\ricos\Aurelia\frontend`.

### 6.3 First-time setup from a clean checkout

1. Start containers: `docker compose up -d`.
2. In `backend/`, ensure `.env` exists. If missing, copy `.env.example` → `.env`:
   - Keep `APP_URL=http://localhost:8000`, `FRONTEND_URL=http://localhost:5173`.
   - Keep MySQL settings pointing at `DB_HOST=mysql`, `DB_PORT=3306`, `DB_DATABASE=aurelia`, `DB_USERNAME=aurelia`, `DB_PASSWORD=aurelia_dev_password` (this makes `php artisan serve` work correctly — see §2.7).
   - Keep session/cache settings: `SESSION_DRIVER=database`, `SESSION_COOKIE=aurelia-session`, `SESSION_LIFETIME=120`, `SANCTUM_STATEFUL_DOMAINS=localhost:5173,127.0.0.1:5173,localhost`, `CACHE_STORE=database`, `QUEUE_CONNECTION=database`.
   - Keep `MAIL_MAILER=log` for local development (reset and verification emails are written to `backend/storage/logs/laravel.log` instead of SMTP).
3. Generate app key if `APP_KEY` is empty: `docker compose exec backend php artisan key:generate`.
4. Run migrations (non-destructive — never run `migrate:fresh` or `db:wipe` on the shared dev DB): `docker compose exec backend php artisan migrate`.
5. Seed **fake** local accounts (automatically disabled when `APP_ENV=production`): `docker compose exec backend php artisan db:seed`.
6. In host `frontend/`: `npm install`, then `npm run dev`. Open `http://localhost:5173/login`.

### 6.4 Fake local development accounts

All four are seeded by `DatabaseSeeder` with password **`Password123!`**, verified emails and `is_active = true`. Use **only** fake data locally:

| Email | Password | Role | Scope after login |
|---|---|---|---|
| `patient@example.test` | `Password123!` | Patient | `/my/appointments` |
| `dentist@example.test` | `Password123!` | Dentist | `/dentist/schedule` (assigned both fake branches) |
| `staff@example.test` | `Password123!` | Staff | `/staff` (assigned Makati test branch) |
| `owner@example.test` | `Password123!` | Owner | `/owner` |

Seeded fake branches (note the em dash `—` U+2014 in the names):
- `Aurelia Test Branch — Makati` (`123 Sample Street, Makati City (Fake Address)`)
- `Aurelia Test Branch — Quezon City` (`456 Sample Avenue, Quezon City (Fake Address)`)

### 6.5 Creating a real owner account (hidden password prompt)

`CreateOwnerCommand` (`backend/app/Console/Commands/CreateOwnerCommand.php`, auto-discovered):

```sh
docker compose exec backend php artisan aurelia:create-owner
# Or prefill name/email as options (never pass password via CLI!):
docker compose exec backend php artisan aurelia:create-owner --name="Clinic Owner" --email="owner@clinic.example"
```

- `--name` and `--email` are optional and prompted interactively if omitted.
- Password is prompted twice via Laravel's hidden `$this->secret()` prompt so it never appears in shell history or `ps`. There is intentionally no `--password` option.
- Password must satisfy `Password::defaults()` (≥10 chars, letters and numbers) and match confirmation; email must be unique.
- Created user gets `role = owner`, `branch_id = null`, `is_active = true` and `email_verified_at = now()` (clinic-provisioned accounts are pre-verified; `privacy_accepted_at` is `null` until/unless set — owner account creation is performed by the clinic itself). Duplicate email fails safely with exit code 1 and creates nothing.

Staff and dentist accounts have no public self-registration; they are intended to be provisioned by the owner (admin user-management UI is future work; for local testing the seeder creates fake ones).

### 6.6 Reading password reset and verification emails locally

With `MAIL_MAILER=log`, Laravel writes raw MIME messages (`multipart/alternative`, quoted-printable HTML) to `backend/storage/logs/laravel.log` on the bind mount (`./backend/storage/logs/laravel.log` on host).

Two things matter when extracting a link programmatically:
1. Join quoted-printable **soft line breaks** first: remove `=\r?\n` sequences.
2. Replace `&amp;` with `&` in URLs (HTML part encodes query `&` as `&amp;`).
3. Do **not** blindly quoted-printable-decode `=XX` sequences across the whole body — hex reset tokens legitimately contain substrings like `=e1` that would be corrupted into bytes. Strip soft breaks only, then match the URL and decode HTML entities.

Quick PowerShell helper (run on host, reads the latest email block):

```powershell
$log = Get-Content "backend/storage/logs/laravel.log" -Raw
$lastDebug = $log.LastIndexOf("local.DEBUG:")
$tail = if ($lastDebug -ge 0) { $log.Substring($lastDebug) } else { $log }
$joined = [regex]::Replace($tail, "=\r?\n", "")
$joined = $joined -replace '&amp;', '&'
[regex]::Matches($joined, 'https?://[^\s"''<>]+(?:reset-password|verify-email)[^\s"''<>]*') |
  ForEach-Object { $_.Value } | Select-Object -Last 2
```

Paste the resulting `http://localhost:8000/api/auth/verify-email/...` URL into a browser to verify, or open `http://localhost:5173/reset-password?token=...&email=...` (replace the backend origin if opening a reset URL directly — Laravel's reset link points to `FRONTEND_URL` already, so only the verification link points to `APP_URL:8000`).

### 6.7 Configuring Google, Facebook and Apple OAuth

OAuth client secrets live **only** in `backend/.env` (server-side). Nothing OAuth-related is placed in `frontend/` or Vite env vars.

`backend/config/services.php` keys (also listed in `.env.example`):

| Provider | Env keys | Default redirect URI | Provider developer console callback URL to whitelist |
|---|---|---|---|
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | `${APP_URL}/auth/google/callback` → `http://localhost:8000/auth/google/callback` | Authorized redirect URI: `http://localhost:8000/auth/google/callback` |
| Facebook | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `FACEBOOK_REDIRECT_URI` | `${APP_URL}/auth/facebook/callback` → `http://localhost:8000/auth/facebook/callback` | Valid OAuth Redirect URI: `http://localhost:8000/auth/facebook/callback` |
| Apple | `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET`, `APPLE_REDIRECT_URI` | `${APP_URL}/auth/apple/callback` → `http://localhost:8000/auth/apple/callback` | Return URL: `http://localhost:8000/auth/apple/callback` |

Notes:
- Leave `*_CLIENT_ID` and `*_CLIENT_SECRET` blank to keep a provider disabled. `GET /api/auth/providers` returns which providers currently have complete server-side credentials (`isConfigured` requires non-empty `client_id`, `client_secret` and `redirect` plus a supported driver). It returns booleans only — never credentials.
- For Google: create OAuth 2.0 Client ID (Web application) in Google Cloud Console with the redirect URI above and scopes `openid email profile` (Socialite defaults). **2027-01-02:** Local Google credentials are now configured in `backend/.env` (never committed), with `http://localhost:8000/auth/google/callback` registered in Google Console and `http://localhost:5173` as the SPA origin. `SocialAuthService::availability()` now reports `google: true`.
- For Facebook: create a Meta app with **Facebook Login** product and add the redirect URI. Note Facebook requires HTTPS for redirect URIs except `localhost` (which Meta allows for development).
- For **Apple**:
  1. Install the community Apple Socialite driver **after explicit approval**: `docker compose exec backend composer require socialiteproviders/apple`. `SocialAuthService::isSupported('apple')` checks `class_exists('SocialiteProviders\\Apple\\Provider')` — before that package exists, Apple always reports `false` and cleanly bounces back to `/login` with `provider_not_configured` rather than crashing.
  2. Configure Apple Services ID (`APPLE_CLIENT_ID`), generated client-secret JWT (`APPLE_CLIENT_SECRET` — Apple uses a signed ES256 JWT as client secret, which expires at most 6 months out and must be regenerated before expiry), and return URL. Apple only returns the user's `name` on the very first authorization — `SocialAuthService` handles missing names by letting the user enter their name on `/onboarding`, and missing email by asking for email on `/onboarding` (`provider_email` nullable).

### 6.8 Login panel image (`login.png`)

`LoginPage` renders `<img src="/images/login.png" ... />` as the only content in the left/top panel, with `object-cover` (height 224px on mobile, 288px on `sm`, full panel height on `lg`). Vite serves static files from `frontend/public/` at the site root, so replace the image at:

```text
frontend/public/images/login.png
```

No code change is needed to swap the artwork. The current file is a copy of `frontend/public/images/hero-dental-clinic.png`; replace it with the final login photo when available. There is no SVG fallback — a missing image renders as a blank brand-panel background.

### 6.9 Running checks

```powershell
# Backend tests (inside container — uses sqlite :memory:, never touches MySQL):
docker compose exec backend ./vendor/bin/phpunit
# Or:
docker exec -w /var/www/html aurelia-backend php artisan test

# Backend code style check (Pint, dry-run):
docker exec -w /var/www/html aurelia-backend ./vendor/bin/pint --test

# Frontend checks (on host in frontend/):
cd frontend
npm run lint      # eslint .
npx tsc -b        # TypeScript project references check
npm run build     # tsc -b && vite build
```

---

## 7. Verification Record (Actually Executed)

Nothing below is claimed without having been run. All runs happened on 2027-01-01 in this workspace.

### 7.1 Backend PHPUnit — **PASSED (61 tests, 569 assertions, 25.32s)**

- Command run inside `aurelia-backend`: `./vendor/bin/phpunit` (via `docker exec` / `docker compose exec backend`).
- Environment: forced sqlite `:memory:`, `CACHE_STORE=array`, `SESSION_DRIVER=database`, `MAIL_MAILER=array`, `APP_ENV=testing`. Live MySQL was never touched by PHPUnit.
`./vendor/bin/phpunit --list-tests` lists exactly **61 executable test cases** (48 test methods, with data providers expanding some methods into multiple cases). Breakdown by file (method names inspected):

| Test file | Methods | Coverage |
|---|---|---|
| `tests/Unit/RedirectTargetTest.php` | 4 | Unsafe targets rejected (external URLs, `//`, backslashes, encoded tricks), safe paths + non-sensitive query key allowlist, role scoping for protected paths, dot-segment normalization and `..` above-root rejection. |
| `tests/Feature/ExampleTest.php` | 1 | Framework smoke test (`RefreshDatabase` on sqlite `:memory:`). |
| `tests/Feature/Auth/LoginTest.php` | 12 | Each role logs in with expected `redirect_to` and `UserResource` profile shape; identical non-enumerating error for unknown email / wrong password / social-only account; deactivated 403 only with correct password; session ID regenerated and old session invalidated; `remember` recaller cookie; 5-failure per-email/IP limit and reset after success; IP-wide 30-failure credential-stuffing limit across emails; POST-only logout invalidating session; `/me` requires auth and active account; `active` middleware revokes live session of deactivated user; **no public manual registration endpoint** (`test_no_public_manual_registration_endpoint_exists`); structured `422` validation error shape. |
| `tests/Feature/Auth/PasswordResetTest.php` | 7 | Identical generic forgot-password message (only existing accounts notified); email validation; forgot-password rate limit; frontend reset URL builder; valid reset sets hashed password once, revokes sessions, token single-use; social-only user sets first password via reset flow; invalid/wrong-email/weak/expired token rejected. |
| `tests/Feature/Auth/EmailVerificationTest.php` | 4 | Signed link marks verified and redirects guest to `/login` (`?verified=1`); logged-in owner of that email redirected to dashboard (`/my/appointments?verified=1`); tampered, expired and wrong-hash links rejected; resend endpoint requires auth and only sends to unverified users. |
| `tests/Feature/Auth/SocialAuthTest.php` | 11 | `/providers` honest config booleans; unconfigured/unsupported provider redirect returns honestly to `/login`; configured provider redirect starts real Socialite OAuth redirect and stores sanitized `redirect`; new social user goes to `/onboarding` without creating a user and completes as `patient` only; onboarding email collision returns validation error (no 500, no duplicate); expired onboarding session and cancel flow; missing provider email requires user-supplied email; returning linked identity logs in same user without duplicate; social login is patient-only and rejects non-patient/deactivated linked accounts; matching email never auto-links or duplicates; OAuth error callback / `InvalidStateException` / provider exceptions redirect friendly without leaking details. |
| `tests/Feature/Auth/RbacAndBranchAccessTest.php` | 7 | `role:` middleware enforces authentication and exact role lists; `canAccessBranch` scoping by role and active status; `UserPolicy` abilities; privileged fields not mass assignable and password hashed once; audit logs append-only and free of sensitive context; `aurelia:create-owner` never accepts a password flag and validates input; `UserRole` enum home paths and labels. |
| `tests/Feature/Auth/RouteThrottleIsolationTest.php` | 2 | Guest route limits have independent counters (no cross-route bucket sharing); authenticated logout limit is not shared with `/me` route. |

### 7.2 Laravel Pint (code style) — **PASSED**

- Command: `./vendor/bin/pint --test` inside `aurelia-backend` → `PASS`, **62 files** checked, 0 style issues.

### 7.3 Frontend lint, TypeScript and production build (on host in `frontend/`) — **ALL PASSED**

- `npm run lint` (`eslint .`) → exit code **0**, 0 errors/warnings.
- `npx tsc -b` → exit code **0**.
- `npm run build` (`tsc -b && vite build`) → exit code **0**, built in **772 ms** (Vite production bundle emitted; role dashboards code-split via `React.lazy`).
- **Frontend unit/component test script:** `package.json` has no `test` script (`dev`, `build`, `lint`, `preview` only) and no Vitest runner was added. Instead, real browser behavior and layout were verified end-to-end with Chrome DevTools Protocol against the real backend and MySQL (§7.4).

### 7.4 Real browser E2E (headless Chrome via CDP, live Vite + Laravel + MySQL) — **78 / 78 CHECKS PASSED, 0 FAILED**

An external (temporary, outside-repo) Node 24 CDP script (`e2e-auth.mjs` in `%TEMP%\opencode`, not committed to the repo) drove a real headless Chrome instance against:
- Laravel API on `http://localhost:8000` (MySQL `aurelia` database),
- Vite dev server on `http://localhost:5173` (left running on host, PID 52424, intentionally not stopped because it predated the verification run).

Trusted input events were dispatched via browser-level `Target.attachToTarget({ flatten: true })` with session verification (`ensureTrustedInput`), so Tab focus and Escape key handling were genuinely exercised as browser input, not synthetic JS `.dispatchEvent()` calls.

Summary of the 78 passing checks by section:

1. **Layout, design tokens and accessibility baseline (24 checks)**
   - Desktop 2-column split at 1440px viewport (two ~712.5px client columns); branding section precedes form in DOM order and sits above form on tablet (768px) and mobile (375px); zero horizontal overflow at all three widths.
   - Exact `h1` `Welcome Back`, subtitle text, wordmark, `Forgot Password`, `Sign In`, `OR CONTINUE WITH` divider, and three enabled `Continue with Google/Facebook/Apple` buttons each containing a rendered inline `<svg>`.
   - `/images/Aurelia_Dental_Clinic.png` network request observed and `StudioIllustration` SVG fallback rendered on missing file; positive image branch also tested by temporarily writing a valid 1×1 PNG to `frontend/public/images/Aurelia_Dental_Clinic.png`, confirming the real `<img>` renders with `src="/images/Aurelia_Dental_Clinic.png"`, `naturalWidth > 0` and `alt="AURELIA Dental Clinic welcoming clinic interior"`, then deleting the temporary file and empty `images` folder in `finally`.
   - Computed styles: primary `rgb(15, 118, 110)`, button border-radius `8px`, input border `rgb(100, 116, 139)`, white card surface, Inter 16px body, `h1` font-weight `600`, minimum rendered font size `14px` across all text nodes, all interactive targets ≥44px.
   - Real Terms and Privacy pages load via links; no Sign up / Register controls exist.
   - XSS-safe `?social_error=...` banner: payload string never inserted as HTML and unknown codes get generic friendly copy.
2. **Form behavior, non-enumeration and CSRF/CORS security (12 checks)**
   - Labels positioned above inputs; submitting empty/invalid form sets `aria-invalid="true"`, links `aria-describedby` error nodes, shows error text below inputs, and focuses the first invalid field (`#login-email`).
   - Show/hide password toggles input `type` between `password` and `text`.
   - Wrong password and unknown email return identical HTTP `422` `invalid_credentials` payload and identical UI banner text.
   - `audit_logs` rows for those attempts have `event = auth.login_failed` and `context` containing only `{"outcome":"invalid_password"}` or `{"outcome":"unknown_email"}` — checked via SQL that context contains no password or email strings.
   - Login response sets `aurelia-session` (`HttpOnly`, `SameSite=Lax`) and `XSRF-TOKEN` cookies.
   - CSRF verified over live HTTP: forged token → 419; cross-site Origin without token → 419; valid CSRF cookie + header → 422 business validation; untrusted `Origin: https://evil.example` gets 401 on `/api/auth/me` and `/api/auth/logout` and no `Access-Control-Allow-Origin`.
   - Login failure throttle: 5 failed attempts → 6th returns `429` `too_many_attempts` with `Retry-After` header.
   - `/onboarding` with no pending session shows friendly session-expired UI.
3. **Unconfigured social provider round-trips (6 checks)**
   - Clicking Google, Facebook and Apple buttons navigates through real `/auth/{provider}/redirect`, round-trips back to `/login?social_error=provider_not_configured&provider=...`, displays friendly provider-specific banner and strips the one-time query params from `location.search` (`history.replaceState` / router replace).
4. **Real forgot/reset password flow using emailed links (10 checks)**
   - Forgot password UI and API return identical 200 + generic banner for unknown and registered emails (E2E-created temporary user).
   - Real reset email captured from `backend/storage/logs/laravel.log`; extracted link pointed to `http://localhost:5173/reset-password?token=...&email=...`; submitting new password on `/reset-password` succeeded and redirected to `/login?reset=1` showing `Password reset complete`.
   - Old password rejected afterwards (`422 invalid_credentials`); new password logs in and lands on `/my/appointments`. Weak password rejected inline.
5. **Email verification (6 checks)**
   - Tampered signature navigated in browser → redirected to `/login` showing `Verification link invalid or expired`.
   - Guest opening valid signed URL → `email_verified_at` populated in MySQL, redirected to `/login?verified=1` (`Email verified` banner).
   - Unverified patient dashboard shows verification warning and working resend button → sends real verification email and shows confirmation.
   - Logged-in user clicking verification `<a>` link in browser → verified in DB and redirected to `/my/appointments?verified=1` with `Email address verified` message and warning removed.
6. **RBAC redirects, open-redirect protection, logout and role shells (16 checks)**
   - Guest visiting `/owner` redirected to `/login`; owner login returned to intended `/owner`.
   - Cross-role dashboard URLs bounce each role to its own home.
   - Logout revokes session server-side (`/api/auth/me` returns `401` afterwards).
   - Open-redirect attempts (`redirect=https://evil.example.com/phish`, `redirect=//evil.example.com`, cross-role `redirect=/owner` for patient) all land on `/my/appointments`.
   - Allowlisted query `?redirect=/my/appointments?branch=1&evil=x` keeps `branch=1` and strips `evil`.
   - Patient shell uses simple top nav (no sidebar); dentist sidebar lists `Aurelia Test Branch — Makati` and Quezon City branch; mobile sidebar toggle has `aria-expanded` and Escape closes it (trusted key event); staff shell displays its branch name, `Assigned branch` and text `Staff` badge.
7. **Keyboard focus, reduced motion and runtime database (4 checks)**
   - Trusted Tab 1 focuses `#login-email` with computed `outline: 2px solid rgb(15, 118, 110)`; Tab 2 focuses `#login-password` with 2px outline.
   - Emulated `prefers-reduced-motion: reduce` reduces transition duration (`1e-05s` / `0.01ms`).
   - Confirmed application runtime database is MySQL (not sqlite) for the E2E environment.

**Post-E2E cleanup (verified by SQL and Artisan):**
- All temporary `e2e-*@example.test` users and their `sessions` rows deleted.
- MySQL `users` table restored to exactly the 4 seeded accounts: `dentist@example.test`, `owner@example.test`, `patient@example.test`, `staff@example.test`.
- Seeded `patient@example.test` password verified still `Password123!` (`patientPasswordOk: true`).
- `php artisan cache:clear` run (clears `cache` table rate-limit counters; sessions live in `sessions`).
- Headless test Chrome on port 9222 was **stopped** after the run. Pre-existing Vite dev server (`http://localhost:5173`, PID 52424) was **left running**.
- `frontend/public` verified clean afterwards (no temporary test image left behind).

### 7.5 Live MySQL migration status (checked 2027-01-01)

`docker exec -w /var/www/html aurelia-backend php artisan migrate:status` reported all 8 migrations in batch `[1]` with status `Ran` (listed in §5.4).

---

## 8. Requirement-to-Verification Traceability

| Requirement (from `AGENTS.md`, `frontend/AGENTS.md`, `DESIGN.md` and user instructions) | How it was met | How it was verified |
|---|---|---|
| Single `/login` for all roles, split desktop / stacked mobile with branding on top | `LoginPage.tsx` CSS grid, branding `<section>` first in DOM | Chrome E2E Section 1 (computed widths, DOM order, 3 viewports) |
| Exact copy, social buttons + inline SVGs, Terms/Privacy links, no sign-up | `LoginPage.tsx`, `SocialIcons.tsx`, `TermsOfServicePage.tsx`, `PrivacyPolicyPage.tsx` | Chrome E2E Section 1 text/DOM assertions, `/api/auth/register` 404 |
| `DESIGN.md` tokens, Inter, font sizes ≥14px, radii, ≥44px targets, focus rings, reduced motion | `index.css` `@theme`, `index.html` Inter link, Tailwind token classes only in components | Chrome E2E Sections 1 and 7 computed styles; ESLint/build pass |
| Friendly validation (`aria-describedby`/`aria-invalid`), loading and error states, show/hide password | `TextInput`, `PasswordInput`, `Alert`, `LoginPage` handlers | Chrome E2E Section 2 + backend validation feature tests |
| Sanctum cookie sessions + CSRF, no token storage in localStorage | `statefulApi()`, `csrf.ts`, `client.ts`, `config/sanctum.php`, `config/cors.php` | `LoginTest`, `RouteThrottleIsolationTest`, Chrome E2E Section 2 |
| No `/api/auth/register`, no registration page/tab | Routes omit register; `NotFoundPage` catches unknown paths | `routes/api.php`, Chrome E2E Section 1 |
| Social-only new patient registration via Google/Facebook/Apple → `/onboarding` → email verification | `SocialAuthService`, `SocialAuthController`, `OnboardingPage.tsx` | `SocialAuthTest` (with `Socialite::fake`), `EmailVerificationTest`; live unconfigured round-trip and verification emails in Chrome E2E Sections 3, 5. Live OAuth handshake pending credentials (§9). |
| Identity by `provider` + `provider_user_id`, never match/link by email alone, no duplicates | Unique composite index on `social_accounts`, `lockForUpdate` + transaction + race catch, `email_exists_link_required` | `SocialAuthTest` (including collision and unique constraint cases) |
| Never fake social login or expose OAuth secrets | Real Socialite redirect only when configured; unconfigured redirects to `/login?social_error=provider_not_configured`; only booleans in `/providers` | `SocialAuthTest`, Chrome E2E Section 3 |
| Real forgot/reset password, revokes sessions, policy min 10 letters+numbers | `AuthService::sendPasswordResetLink`/`resetPassword`, `Password::defaults()` | `PasswordResetTest`, Chrome E2E Section 4 using real email from log |
| Email verification, signed links, resend | `MustVerifyEmail`, `URL::temporarySignedRoute`, `EmailVerificationTest` | `EmailVerificationTest`, Chrome E2E Section 5 |
| RBAC preserved with role-home redirects and safe redirect targets | `UserRole`, `EnsureUserHasRole`, `EnsureAccountIsActive`, `UserPolicy`, `canAccessBranch`, `RedirectTarget` | `RbacAndBranchAccessTest`, `RedirectTargetTest`, Chrome E2E Section 6 |
| Minimal dependencies, docs updated | Only Sanctum/Socialite and router/Tailwind added; `LOGIN.md`, `docs/api.md`, `docs/database.md`, `AGENTS.md` | `composer.json`/`package.json` diffs, `Pint`, `eslint`, `tsc -b`, `vite build` |

---

## 9. Remaining Work / Known Limitations

1. **Live OAuth against real Google, Facebook and Apple accounts has not been run end-to-end.**
   - Google credentials are now set in local `backend/.env` (`.env.example` stays blank), and `SocialAuthService::availability()` reports `google: true`; the live Google authorization-code exchange still needs to be exercised in a browser. `FACEBOOK_*` and `APPLE_*` remain blank in `.env` and `.env.example`. OAuth callback handling is verified via PHPUnit `Socialite::fake` tests and the unconfigured browser round-trip in real Chrome, but no real provider authorization-code exchange, real Apple `id_token`/name-only-first-consent behavior, or Meta/Google app review settings have been exercised.
   - To finish: create developer apps with the callback URLs in §6.7, add credentials to `backend/.env`, run `php artisan config:clear`, and test real login/onboarding/cancel/email-mismatch cases in a browser.
2. **Apple OAuth driver package not installed.**
   - `socialiteproviders/apple` is intentionally not installed (third-party dependency requiring approval). `isSupported('apple')` returns `false` until `composer require socialiteproviders/apple` is run inside `aurelia-backend`. Until then `Continue with Apple` is visible and accessible and reports honestly that Apple sign-in is not available yet.
3. **Final `login.png` artwork to be confirmed.**
   - `frontend/public/images/login.png` currently holds a copy of the supplied `hero-dental-clinic.png`. Replace that file with the intended login image (§6.8) — no code edit required.
4. **Email delivery uses the `log` mail driver locally.**
   - Reset and verification emails are verified end-to-end from `backend/storage/logs/laravel.log`. Production/staging SMTP or transactional mail provider credentials, sender domain SPF/DKIM setup and queued mail delivery are not configured in this task. If mail is later queued, a queue worker (`php artisan queue:work`) will be needed (currently notifications are sent synchronously).
5. **Role dashboards are auth landing shells, not business modules.**
   - `/my/appointments`, `/dentist/schedule`, `/staff` and `/owner` currently provide role-scoped navigation, user/branch context, email verification prompts and logout. Appointment booking, rescheduling/cancellation, dentist schedules/leave, patient/treatment records, payments, reviews and owner reports are separate future phases.
6. **Booking return integration is ready at the URL-contract level but not wired to a booking flow yet.**
   - `RedirectTarget` / `rbac.ts` already preserve allowlisted non-sensitive query params (`branch`, `service`, `dentist`, `date`, `time`, `step`) and role-scoped `/my/...` paths so a future `Book Appointment` page can pass a safe `?redirect=...` target. `RedirectTarget::forRole` / `resolvePostAuthTarget` also allow the public paths `/`, `/privacy-policy` and `/terms-of-service`; everything else is role-scoped or falls back to the role home. Health reasons / visit notes are intentionally never part of URLs.
7. **Legal review and self-service data deletion are future items (RA 10173).**
   - `/privacy-policy` and `/terms-of-service` provide real, linked baseline pages (no dead links), and `privacy_accepted_at` is recorded at onboarding. Clinic-specific legal wording review, a public data-deletion request workflow (anonymizing `users` while preserving append-only `audit_logs` with `user_id` set to null), guardian consent capture for patients under 18, and phone verification (phone login is out of scope here; social/email only) remain for later phases.
8. **Owner administration of staff/dentists is not built yet.**
   - `php artisan aurelia:create-owner` creates the first owner; the initial fake staff/dentist users come from `DatabaseSeeder`. An owner-only UI/API to provision staff/dentists and assign branches/dentist pivots is future work. (`UserPolicy::manageStaff`, `role:` and `active` middleware are already in place for it.)
9. **Environment hygiene notes:**
   - Local gitignored `backend/.env` was modified to set MySQL connection values (`DB_HOST=mysql`, etc.) so `php artisan serve` uses MySQL reliably (see §2.7). Because it is gitignored, it is not listed as a tracked modified file in git, but it **was** changed on disk.
   - Leftover unused Vite starter assets (`frontend/src/assets/*.svg`, `frontend/public/icons.svg`) and gitignored `backend/database/database.sqlite` were left untouched; none are referenced by the new pages.
   - Git state was intentionally left **uncommitted**; the user's uncommitted `AGENTS.md` edits and `docs/TODO.md` deletion were preserved.
