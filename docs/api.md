# AURELIA Dental Clinic — API Reference

Scope: authentication, social sign-in/onboarding, email verification and role-based access control implemented so far. Other modules (booking, payments, treatments, reviews, etc.) do not have API endpoints yet. `GET /up` is Laravel's built-in health check.

- Backend base URL (`APP_URL`): `http://localhost:8000` (Docker service `backend`, container `aurelia-backend`).
- Frontend base URL (`FRONTEND_URL`): `http://localhost:5173`.
- In local development the Vite server (`frontend/vite.config.ts`) proxies `/api`, `/sanctum` and `/auth` to `http://localhost:8000` with `changeOrigin: false`. This keeps the browser on the same origin (`http://localhost:5173`) and preserves `Origin`/`Referer` so Laravel/Sanctum recognize requests as stateful.

Related docs: `LOGIN.md` (plan, progress, local setup) and `docs/database.md` (tables, columns, foreign keys, indexes).

---

## 1. Transport, Sessions, Cookies and CSRF

Authentication uses **Laravel Sanctum stateful cookie sessions** (`$middleware->statefulApi()` in `backend/bootstrap/app.php`), backed by the `database` session driver (`SESSION_DRIVER=database`). The SPA does **not** use bearer tokens and never stores auth tokens in `localStorage` or `sessionStorage`.

### Cookies

| Cookie | Readable by JS | Purpose |
|---|---|---|
| `aurelia-session` (`SESSION_COOKIE`) | No (`HttpOnly`) | Encrypted session cookie, `SameSite=Lax`, `Path=/`, host-only (`SESSION_DOMAIN=null`). Regenerated on login, onboarding completion and OAuth callback. |
| `XSRF-TOKEN` | Yes | Laravel's URL-encoded encrypted CSRF token cookie. Sent back on non-GET requests as the `X-XSRF-TOKEN` header (decoded once with `decodeURIComponent`). |
| `remember_web_*` (Laravel recaller) | No (`HttpOnly`) | Set only when `POST /api/auth/login` receives `remember: true`. |

### Stateful domain requirement

Sanctum only runs session and CSRF middleware when `Origin` (or `Referer`) matches `SANCTUM_STATEFUL_DOMAINS` (local default: `localhost:5173,127.0.0.1:5173,localhost`).

- Requests from `http://localhost:5173` (or Vite-proxied requests, which keep `Origin: http://localhost:5173`) are stateful: cookies authenticate and CSRF is enforced on non-GET requests.
- Requests from an untrusted origin (e.g. `Origin: https://evil.example`) are **not** stateful: session cookies do not authenticate them (`GET /api/auth/me` returns 401), and browsers block reading responses via CORS.

### CSRF flow for API clients

1. Call `GET /sanctum/csrf-cookie` with `credentials: 'include'`. This creates a session and sets `XSRF-TOKEN`.
2. For every non-GET request (`POST`, etc.), read `XSRF-TOKEN` from `document.cookie`, `decodeURIComponent` it once, and send it in `X-XSRF-TOKEN` along with `credentials: 'include'`, `Accept: application/json`, `Content-Type: application/json` (when sending a body) and `X-Requested-With: XMLHttpRequest`.
3. On HTTP `419` (CSRF token mismatch), fetch a fresh `GET /sanctum/csrf-cookie` and retry once. `frontend/src/shared/api/client.ts` implements this retry and `src/shared/api/csrf.ts` deduplicates concurrent CSRF fetches.

CSRF mismatches return HTTP `419` (`{"message": "CSRF token mismatch."}`, plus Laravel's local debug fields when `APP_DEBUG=true`).

### CORS (`backend/config/cors.php`)

- `paths`: `api/*`, `sanctum/csrf-cookie` (OAuth `/auth/*` routes are browser top-level navigations, not CORS XHR calls).
- `allowed_origins`: values from `FRONTEND_URL` (comma-separated supported), default `http://localhost:5173`. Never `*`.
- `supports_credentials`: `true`.
- `allowed_methods`: `*`; `allowed_headers`: `*`.
- `exposed_headers`: `Retry-After` (so browser JS can read the retry delay on 429 responses).

### Response caching and JSON wrapping

- `JsonResource::withoutWrapping()` is set globally in `AppServiceProvider`, so `UserResource` is returned directly (no `data` wrapper).
- `POST /login`, `GET /me`, `POST /logout`, `POST /forgot-password`, `POST /reset-password`, `GET /providers`, `GET /onboarding` (200), `POST /onboarding` (201) and all `AuthFlowException` JSON responses send `Cache-Control: no-store, private`.

---

## 2. Rate Limiting

### Named route limiters

All rate limiters are **named** `RateLimiter::for(...)` definitions in `backend/app/Providers/AppServiceProvider.php` and applied via `throttle:<name>`.

**Why named limiters are used:** Laravel's bare `throttle:N,1` keys buckets only by user ID (authenticated) or `domain|ip` (guest), not by route or limit value. Unrelated routes with the same `N` therefore share one counter (e.g., polling `/api/auth/me` exhausts `/api/auth/logout`, or checking `/providers` exhausts `/forgot-password`). Named limiters give every route family its own isolated bucket, verified by `tests/Feature/Auth/RouteThrottleIsolationTest.php`.

| Limiter name | Route(s) | Limit (per 1 minute) | Bucket key |
|---|---|---|---|
| `auth-providers` | `GET /api/auth/providers` | 60 | `providers\|<ip>` |
| `auth-login` | `POST /api/auth/login` | 10 | `login\|<ip>` |
| `auth-forgot-password` | `POST /api/auth/forgot-password` | 5 | `forgot-password\|<ip>` |
| `auth-reset-password` | `POST /api/auth/reset-password` | 10 | `reset-password\|<ip>` |
| `auth-verify-email` | `GET /api/auth/verify-email/{id}/{hash}` | 6 | `verify-email\|<ip>` |
| `auth-me` | `GET /api/auth/me` | 60 | `me\|<user_id or ip>` |
| `auth-logout` | `POST /api/auth/logout` | 30 | `logout\|<user_id or ip>` |
| `auth-onboarding` | `GET /api/auth/onboarding`, `POST /api/auth/onboarding`, `POST /api/auth/onboarding/cancel` | 20 (shared across these three onboarding routes) | `onboarding\|<user_id or ip>` |
| `auth-email-verification` | `POST /api/auth/email/verification-notification` | 6 | `email-verification\|<user_id or ip>` |
| `social-oauth-redirect` | `GET /auth/{provider}/redirect` | 20 | `social-redirect\|<ip>` |
| `social-oauth-callback` | `GET /auth/{provider}/callback` | 20 | `social-callback\|<ip>` |

When a route limiter trips, Laravel's `ThrottleRequestsException` is rendered as HTTP `429` with `Retry-After` headers preserved (see section 3).

### Additional login failure limiter (application-level)

`App\Services\AuthService` also tracks **failed password attempts only** (`CACHE_STORE=database` in local dev):

- **5 failures** per `sha1(email|ip)` within 60 seconds, **or**
- **30 failures** per `sha1(ip)` within 60 seconds

Once tripped (checked before hashing), login returns HTTP `429` `too_many_attempts` with message `Too many attempts. Please wait a moment and try again.` and a `Retry-After` header (seconds remaining, minimum 1). Both failure counters are cleared on a successful login. Successful logins never increment these counters (only route-level `auth-login` applies to them).

The password broker (`config/auth.php`) also enforces a **60-second per-email reset token throttle** and a **60-minute reset token lifetime**.

---

## 3. Error Shapes and Codes

### Standard error envelope

```json
{
  "message": "Human-readable message.",
  "code": "machine_readable_code"
}
```

Validation errors (`422`) include `errors`:

```json
{
  "message": "The email field must be a valid email address.",
  "code": "validation_failed",
  "errors": {
    "email": ["The email field must be a valid email address."]
  }
}
```

`invalid_reset_token` (422) also includes `errors` (`{"token": ["This password reset link is invalid or has expired."]}`).

### `AuthFlowException` codes (`backend/app/Exceptions/Auth/AuthFlowException.php`)

All `AuthFlowException` responses include `Cache-Control: no-store, private`.

| HTTP | `code` | `message` | Extra |
|---|---|---|---|
| 422 | `invalid_credentials` | `These credentials do not match our records.` | Returned identically for unknown email, wrong password and social-only accounts (`password = null`). |
| 403 | `account_deactivated` | `This account has been deactivated. Please contact the clinic for assistance.` | Login with correct password on an inactive account (and onboarding race against deactivated account). |
| 429 | `too_many_attempts` | `Too many attempts. Please wait a moment and try again.` | `Retry-After` header. |
| 422 | `invalid_reset_token` | `This password reset link is invalid or has expired. Please request a new reset link.` | Also `errors.token`. |
| 401 | `onboarding_session_expired` | `Your sign-up session has expired. Please start again with your social account.` | Missing/expired `auth.pending_social` in session. |

### Global JSON renderers (`backend/bootstrap/app.php`, for `api/*` or JSON requests)

| HTTP | `code` | Condition |
|---|---|---|
| 401 | `unauthenticated` | `AuthenticationException` (`auth:sanctum` failed) or `EnsureUserHasRole` with no user. Message: `Unauthenticated.` |
| 401 | `account_deactivated` | `EnsureAccountIsActive` (`active` middleware) when an already-authenticated user's `is_active` becomes `false`. Logs the user out, invalidates the session and regenerates the CSRF token. Message: `This account has been deactivated.` |
| 403 | `forbidden` | `AuthorizationException` / `AccessDeniedHttpException` or `EnsureUserHasRole` role mismatch. |
| 403 | `invalid_signature` | `InvalidSignatureException` on JSON/API requests. Message: `The link is invalid or has expired.` |
| 404 | `not_found` | Unknown `/api/*` route (`NotFoundHttpException`). |
| 419 | *(Laravel default, no `code` field)* | CSRF token mismatch (`TokenMismatchException`). Message: `CSRF token mismatch.` |
| 422 | `validation_failed` | Form request or validator failure (`errors` map included). |
| 429 | `too_many_attempts` | Route named limiter exceeded (`Retry-After` header present). Message: `Too many attempts. Please try again later.` |

Non-JSON browser requests to `GET /api/auth/verify-email/{id}/{hash}` with an invalid/expired signature are redirected (302) to `{FRONTEND_URL}/login?verification_error=1` instead of receiving the JSON 403.

---

## 4. Shared Types

### `User` object (`App\Http\Resources\UserResource`)

Returned unwrapped inside `user`:

```json
{
  "id": 4,
  "name": "Sample Patient",
  "email": "patient@example.test",
  "role": "patient",
  "branch_id": null,
  "branch": null,
  "branches": [],
  "email_verified_at": "2027-01-01T10:00:00+08:00"
}
```

| Field | Type | Notes |
|---|---|---|
| `id` | integer | User primary key. |
| `name` | string | Full name. |
| `email` | string | Lowercase-normalized email. |
| `role` | string | One of `patient`, `dentist`, `staff`, `owner` (`App\Enums\UserRole`). |
| `branch_id` | integer \| null | Staff's assigned branch FK (`null` for patient, owner, and multi-branch dentists). |
| `branch` | `{id: number, name: string}` \| null | Present when the `branch` relation is loaded and non-null (e.g. staff), otherwise `null`. |
| `branches` | array of `{id: number, name: string}` | Dentist's assigned branches from `branch_dentist` when loaded (populated by `login`/`me`/onboarding); `[]` otherwise. |
| `email_verified_at` | string (ISO 8601) \| null | `null` until verified. |

Never exposed: `password`, `remember_token`, `phone`, `privacy_accepted_at`, `is_active`, social IDs. Social `provider_user_id` is never exposed to frontend code.

### Roles and default home paths

| Role value | Label | Home path (`UserRole::homePath()`) | Allowed redirect prefix (`UserRole::prefix()`) |
|---|---|---|---|
| `patient` | Patient | `/my/appointments` | `/my` |
| `dentist` | Dentist | `/dentist/schedule` | `/dentist` |
| `staff` | Staff | `/staff` | `/staff` |
| `owner` | Owner | `/owner` | `/owner` |

### Redirect target sanitization (`App\Support\RedirectTarget` and `src/features/auth/rbac.ts`)

`POST /api/auth/login` and `GET /api/auth/me` return `redirect_to` = the user's role home path. OAuth callback and onboarding compute `redirect_to` using `RedirectTarget::forRole($intended, $role)` (and the frontend re-checks with `resolveRedirectForRole`/`resolvePostAuthTarget`).

`RedirectTarget::sanitize($raw)`:
- Accepts only non-empty strings up to 2048 chars starting with `/` and **not** `//`.
- Rejects control characters/whitespace and `\`, and encoded variants `%2f`, `%5c`, `%00`, `%2e` (case-insensitive).
- Rejects URLs with scheme, host, user or password parts. Resolves `.` and `..` segments (rejecting `..` above root).
- Keeps **only** query parameters with keys in `['branch', 'service', 'dentist', 'date', 'time', 'step']` and values up to 100 chars. All other query parameters are dropped.

`RedirectTarget::forRole($raw, $role)`:
- If sanitized path is `/`, `/privacy-policy` or `/terms-of-service`, returns it.
- Else if sanitized path equals the role prefix or starts with `<prefix>/`, returns it.
- Otherwise falls back to the role's home path.

---

## 5. API Endpoints (`/api/auth/*`)

All routes below are defined in `backend/routes/api.php` under the `/api/auth` prefix in Laravel's `api` route group. Sanctum's `$middleware->statefulApi()` in `bootstrap/app.php` prepends `EnsureFrontendRequestsAreStateful`, which attaches session cookies, CSRF verification and Sanctum's auth guard to requests whose `Origin`/`Referer` matches `SANCTUM_STATEFUL_DOMAINS`.

### `POST /api/auth/login`

- **Auth:** Public (CSRF required). **Throttle:** `auth-login` (10/min/IP) + failure limiter.
- **Body:**
  | Field | Rules |
  |---|---|
  | `email` | required, string, email, max:255 (trimmed and lowercased before validation) |
  | `password` | required, string, max:255 |
  | `remember` | optional, boolean |

- **Success `200`:**
  ```json
  {
    "user": { "id": 4, "name": "Sample Patient", "email": "patient@example.test", "role": "patient", "branch_id": null, "branch": null, "branches": [], "email_verified_at": "2027-01-01T10:00:00+08:00" },
    "redirect_to": "/my/appointments"
  }
  ```
  Session ID is regenerated; failure counters are cleared. Audit: `auth.login_succeeded` with context `{role, method: "password"}`.
- **Errors:**
  - `422 validation_failed` — invalid email format or missing fields.
  - `422 invalid_credentials` — unknown email, wrong password, or `password = null` social-only account (identical message; a precomputed dummy bcrypt hash equalizes timing when no password hash exists). Increments failure counters. Audit: `auth.login_failed` with context `{outcome: "unknown_email"|"invalid_password"}` (never logs the email or password).
  - `403 account_deactivated` — only returned **after** password verification succeeds and `is_active` is `false`. Audit: `auth.login_blocked_inactive`.
  - `429 too_many_attempts` + `Retry-After`, or `419` CSRF mismatch.

### `GET /api/auth/me`

- **Auth:** `auth:sanctum`, `active`. **Throttle:** `auth-me` (60/min per user/IP).
- **Success `200`:** Same `{user, redirect_to}` shape as login (`branch` and `branches` relations loaded).
- **Errors:** `401 unauthenticated` (not logged in, or untrusted non-stateful origin); `401 account_deactivated` (deactivated mid-session — session is invalidated); `429 too_many_attempts`.

### `POST /api/auth/logout`

- **Auth:** `auth:sanctum`, `active`. **Throttle:** `auth-logout` (30/min per user/IP). CSRF required.
- **Success `200`:** `{"message": "Logged out."}`
  Logs out the `web` guard, invalidates the current session and regenerates its CSRF token. Audit: `auth.logged_out`. Revokes only the current session (use password reset or account deactivation to revoke all sessions).
- **Errors:** `401 unauthenticated` / `401 account_deactivated`, `419`, `429`.

### `POST /api/auth/forgot-password`

- **Auth:** Public (CSRF required). **Throttle:** `auth-forgot-password` (5/min/IP) + broker 60s/email throttle.
- **Body:** `{"email": "patient@example.test"}` (`required|string|email|max:255`, trimmed/lowercased).
- **Success `200` (always, whether or not the email is registered):**
  ```json
  { "message": "If an account exists for that email, a password reset link has been sent." }
  ```
  Only an existing account receives a notification. Email contains a link of the form:
  `{FRONTEND_URL}/reset-password?token=<64-hex-or-broker-token>&email=<urlencoded-email>` (built by `ResetPassword::createUrlUsing` in `AppServiceProvider`).
  Audit: `auth.password_reset_requested` with `context: {"status": "<broker status constant>"}` (e.g. `passwords.sent`, `passwords.user`, `passwords.throttled`). Never includes the email.
- **Errors:** `422 validation_failed` (invalid email format), `429 too_many_attempts`, `419`.

### `POST /api/auth/reset-password`

- **Auth:** Public (CSRF required). **Throttle:** `auth-reset-password` (10/min/IP).
- **Body:**
  | Field | Rules |
  |---|---|
  | `token` | required, string |
  | `email` | required, string, email, max:255 (trimmed/lowercased) |
  | `password` | required, string, `confirmed` (so `password_confirmation` must be present and equal), `Password::defaults()` |
  | `password_confirmation` | must match `password` (enforced by `confirmed`) |

  **`Password::defaults()`:** minimum **10 characters**, at least one **letter**, at least one **number**.
- **Success `200`:** `{"message": "Your password has been reset. Please sign in with your new password."}`
  Effects inside the broker callback:
  - Sets new hashed password (`hashed` cast) and rotates `remember_token` (60 random characters).
  - Deletes **all** `sessions` rows for that user (`DB::table('sessions')->where('user_id', $user->id)->delete()`), logging out every browser/device.
  - Token is single-use (deleted by Laravel's token repository on reset).
  - Fires `PasswordReset` event; audit `auth.password_reset_succeeded`. Does **not** auto-login; user signs in at `/login` (frontend `ResetPasswordPage` redirects to `/login?reset=1`).
  - Also works for social-only users with `password = null` to set their first password.
- **Errors:**
  - `422 validation_failed` — password too short / missing letters / missing numbers / unconfirmed, or invalid email format.
  - `422 invalid_reset_token` — wrong, expired (>60 min), mismatched-email or already-used token (with `errors.token`). Audit `auth.password_reset_failed` with `context.status`.
  - `429 too_many_attempts`, `419`.

### `GET /api/auth/providers`

- **Auth:** Public. **Throttle:** `auth-providers` (60/min/IP).
- **Success `200`:**
  ```json
  { "providers": { "google": false, "facebook": false, "apple": false } }
  ```
  Each value is `SocialAuthService::isConfigured($provider)`: `client_id`, `client_secret` and `redirect` must all be non-empty in `config/services.php`, and the driver must be supported. `apple` additionally requires `class_exists('SocialiteProviders\\Apple\\Provider')` (false unless `socialiteproviders/apple` is installed). Only booleans are returned, never credentials.
  Note: `LoginPage` always renders all three social buttons enabled and lets `/auth/{provider}/redirect` handle unconfigured providers honestly; this endpoint is available for callers that want to inspect configuration.

### `GET /api/auth/verify-email/{id}/{hash}` (route name: `verification.verify`)

- **Auth:** Signed URL middleware (`signed`) — no session required (works for guests and logged-in users). **Throttle:** `auth-verify-email` (6/min/IP).
- **URL parameters & query:**
  - `{id}` — user ID; `{hash}` — `sha1($user->getEmailForVerification())`.
  - `expires` — Unix timestamp (generated with `now()->addMinutes(60)` — **60-minute lifetime**).
  - `signature` — Laravel HMAC signature over the full URL.
  - Built with `URL::temporarySignedRoute('verification.verify', ...)` so the host is backend `APP_URL` (e.g. `http://localhost:8000/api/auth/verify-email/...`).
- **Behavior:**
  1. Middleware `signed` validates signature and expiry (on failure see below).
  2. Controller loads `User::find($id)` and compares `hash_equals(sha1($user->getEmailForVerification()), $hash)`.
     - If no user or hash mismatch: JSON requests (`Accept: application/json`) get `403` `{"message": "This verification link is invalid.", "code": "invalid_verification_link"}`; browser requests redirect (302) to `{FRONTEND_URL}/login?verification_error=1`.
  3. If not already verified, calls `markEmailAsVerified()` and records audit `auth.email_verified`. If already verified, succeeds idempotently without a duplicate audit row.
  4. Success response:
     - JSON requests: `200` `{"message": "Your email address has been verified."}`.
     - Browser requests when logged-in session belongs to **this same user** (`$request->user()?->id === $user->id`): 302 redirect to `{FRONTEND_URL}/my/appointments?verified=1` (`MyAppointmentsPage` shows "Email address verified" banner and removes `verified` from URL).
     - Browser requests otherwise (guest, or logged in as someone else): 302 redirect to `{FRONTEND_URL}/login?verified=1` (`LoginPage` shows "Email verified" banner; if logged in as someone else it redirects to that user's home). Verification **never** creates a login session for a guest.
- **Invalid/expired signature (`InvalidSignatureException`):**
  - Browser (`api/auth/verify-email/*` without JSON `Accept`): 302 `{FRONTEND_URL}/login?verification_error=1`.
  - JSON: `403` `{"message": "The link is invalid or has expired.", "code": "invalid_signature"}`.

### `POST /api/auth/email/verification-notification` (route name: `verification.send`)

- **Auth:** `auth:sanctum`, `active`. **Throttle:** `auth-email-verification` (6/min per user/IP). CSRF required.
- **Body:** None.
- **Success `200`:**
  - Already verified: `{"message": "Your email address is already verified."}` (no email sent).
  - Otherwise: sends `VerifyEmail` notification (signed URL above via `VerifyEmail::createUrlUsing`) and returns `{"message": "A new verification link has been sent to your email address."}`.
- **Errors:** `401 unauthenticated`, `401 account_deactivated`, `429 too_many_attempts`, `419`.

### Social onboarding endpoints (session-bound pending identity)

These endpoints intentionally do **not** use `auth:sanctum` — the user does not have an account yet. Identity comes exclusively from the server-side session key `auth.pending_social` written during OAuth callback after `session()->regenerate()`. **Never pass `provider` or `provider_user_id` from the client or query string.**

All three share `throttle:auth-onboarding` (20/min per user/IP). POST endpoints require CSRF.

#### `GET /api/auth/onboarding`

- **Success `200`:**
  ```json
  { "onboarding": { "provider": "google", "name": "Sample Name", "email": "provider-email@example.com" } }
  ```
  `email` is `null` when the provider did not return one (user types it). `name` may be an empty string if the provider returned none. `provider_user_id` is never returned.
- **Errors:**
  - `409 already_authenticated`: `{"message": "You are already signed in.", "code": "already_authenticated", "redirect_to": "<role home>"}`.
  - `401 onboarding_session_expired` — no valid pending social session.
  - `429 too_many_attempts`.

#### `POST /api/auth/onboarding`

- **Body (`OnboardingRequest`):**
  | Field | Rules |
  |---|---|
  | `name` | required, string, max:255 (trimmed) |
  | `email` | required, string, email, max:255, unique on `users.email` (trimmed/lowercased) |
  | `privacy_notice_accepted` | required, `accepted` (Laravel `accepted`: `true`, `"true"`, `1`, `"1"`, `"yes"`, `"on"`) |

  Note: FormRequest validation runs before controller/service code, so an invalid payload returns `422 validation_failed` even if no pending session exists. A valid payload with no pending session returns `401 onboarding_session_expired`.
- **Success `201`:**
  ```json
  { "user": { "id": 9, "name": "New Patient", "email": "new@example.test", "role": "patient", "branch_id": null, "branch": null, "branches": [], "email_verified_at": null }, "redirect_to": "/my/appointments" }
  ```
  What happens transactionally (`SocialAuthService::completeOnboarding`):
  1. Reads `auth.pending_social` (`provider`, `provider_user_id`, `provider_email`, `redirect`); missing or incomplete values throw `401 onboarding_session_expired`.
  2. Inside a DB transaction, locks `social_accounts` row for `(provider, provider_user_id)` with `lockForUpdate()`:
     - If already linked (concurrent submission/retry): returns the linked user when they exist, have `role = patient` and `is_active = true`; otherwise throws `AuthFlowException::accountDeactivated()` (`403 account_deactivated`).
  3. Locks any existing `users` row for the normalized `email`:
     - If an account with that email exists, **never links and never creates a duplicate**: throws `422 validation_failed` with `errors.email: ["An account with this email already exists. Please sign in with your email and password."]` and audits `auth.social_link_required` (`{provider, stage: "onboarding"}`).
  4. Otherwise creates `users` row (`password = null`, `role = patient`, `privacy_accepted_at = now()`, `is_active = true`, `branch_id = null`, `email_verified_at = null`) and `social_accounts` row (`provider`, `provider_user_id`, `provider_email`).
  5. Unique-constraint races (SQLSTATE `23000` / `23505`) are caught: if the social identity was linked concurrently to an active patient, that user is reused; otherwise `email` uniqueness validation error is returned.
  6. Clears `auth.pending_social` from the session, logs the user into `web` guard (`remember = false`) and regenerates the session ID. Sends verification email if `email_verified_at` is null. Audits `auth.social_registered` (`{provider, role: "patient"}`).
  7. `redirect_to` = `RedirectTarget::forRole($intended, 'patient')`. Frontend navigates there (typically `/my/appointments`), where `MyAppointmentsPage` displays the unverified-email warning and **Resend verification email** button until verified.
- **Errors:** `422 validation_failed`, `401 onboarding_session_expired`, `403 account_deactivated`, `429 too_many_attempts`, `419`.

#### `POST /api/auth/onboarding/cancel`

- **Body:** None.
- **Success `200`:** `{"message": "Onboarding cancelled."}` — removes `auth.pending_social` from session only. Safe to call when no pending session exists. (Frontend `OnboardingPage` cancel button calls this and navigates back to `/login`, or offers provider restart links.)

---

## 6. OAuth Browser Routes (`routes/web.php`, non-`/api`)

Defined in `backend/routes/web.php` so they run in Laravel's `web` middleware group (cookie session required for Socialite `state` verification). `{provider}` is constrained with `whereIn` to `google`, `facebook`, `apple`; any other value returns 404.

### `GET /auth/{provider}/redirect` (route name: `social.redirect`)

- **Throttle:** `social-oauth-redirect` (20/min/IP).
- **Query:** `redirect` (optional string — sanitized via `RedirectTarget::sanitize()` and saved in session `auth.social_intended_redirect`). Invalid or cross-origin values are ignored safely.
- **Behavior:**
  - Clears any stale `auth.pending_social`.
  - If provider is not configured (`isConfigured` false — including Apple without its package): **302 redirect** to `{FRONTEND_URL}/login?social_error=provider_not_configured&provider={provider}`.
  - If configured: returns Socialite's **302 redirect** to the provider's OAuth authorization URL (with state token stored in session). Apple explicitly requests `['email', 'name']` scopes.

### `GET /auth/{provider}/callback` (route name: `social.callback`)

- **Throttle:** `social-oauth-callback` (20/min/IP).
- **Always responds with a 302 redirect** to `{FRONTEND_URL}` — never JSON and never renders provider exception messages, tokens or OAuth secrets in the URL or page.
- **Outcome matrix:**

| Condition | Redirect target | Audit event (`context`) |
|---|---|---|
| Provider not configured | `/login?social_error=provider_not_configured&provider={p}` | — |
| Query `error` present (user cancelled/declined) | `/login?social_error=access_denied&provider={p}` (clears stored `auth.social_intended_redirect`) | — |
| `Socialite` throws `InvalidStateException` | `/login?social_error=invalid_state&provider={p}` | `auth.social_login_failed` `{provider, outcome: "invalid_state"}` |
| Any other `Throwable` from provider exchange | `/login?social_error=oauth_failed&provider={p}` | `auth.social_login_failed` `{provider, outcome: "provider_error"}` |
| Missing `provider_user_id` (`getId()` empty) | `/login?social_error=oauth_failed&provider={p}` | `auth.social_login_failed` `{provider, outcome: "missing_provider_id"}` |
| `social_accounts` match for `(provider, provider_user_id)` found; user is an active `patient` | `{FRONTEND_URL}` + `RedirectTarget::forRole(intended, 'patient')` (usually `/my/appointments` or sanitized `/my/...`). Logs in `web` guard (no remember) and regenerates session ID. | `auth.login_succeeded` `{role: "patient", method: "social", provider}` |
| Linked `social_accounts` row exists, but linked user is missing or not a `patient` (e.g. staff/dentist/owner account) | `/login?social_error=role_restricted&provider={p}` | `auth.social_login_blocked` `{provider, outcome: "role_restricted"}` |
| Linked user has `is_active = false` | `/login?social_error=account_deactivated&provider={p}` | `auth.login_blocked_inactive` |
| No linked identity, but provider email exists in `users` | `/login?social_error=email_exists_link_required&provider={p}` — **never auto-links by matching email alone and never creates a duplicate user**. User is directed to sign in with email + password. | `auth.social_link_required` `{provider}` |
| No linked identity, email not in `users` (or provider returned no email), session available | Regenerates session and stores `auth.pending_social = {provider, provider_user_id, provider_email, name, redirect}`. Redirects to `{FRONTEND_URL}/onboarding`. **No `users` row is created yet.** | — |
| No linked identity and no session available (defensive fallback; `web` group always has sessions) | `/login?social_error=session_required&provider={p}` | — |

`name` taken from Socialite `getName()` (fallback `getNickname()`), trimmed and truncated to 255 chars; `provider_email` lowercased and trimmed (or `null`).

### `social_error` codes and `/login` banners

`LoginPage` maps codes via `src/features/auth/socialErrors.ts` (unknown codes get a generic fallback; raw query text is never echoed into the DOM, preventing XSS). After reading them once into state, `LoginPage` strips `social_error`, `provider`, `reset`, `verified` and `verification_error` from the URL with `setSearchParams(..., { replace: true })`, preserving other parameters such as `redirect`.

| Code | Banner title (`{Provider}` = Google / Facebook / Apple / `social provider`) |
|---|---|
| `provider_not_configured` | `{Provider} sign-in is not available yet` |
| `access_denied` | `Sign-in was cancelled` |
| `invalid_state` | `Please try signing in again` |
| `oauth_failed` | `We couldn't complete social sign-in` |
| `email_exists_link_required` | `An account with this email already exists` |
| `role_restricted` | `Social sign-in is for patient accounts` |
| `account_deactivated` | `This account is deactivated` |
| `session_required` | `Browser session needed` |
| *(any other non-empty `social_error`)* | `We couldn't complete social sign-in` (generic fallback) |

Other one-time `/login` query flags:
- `reset=1` → success banner `Password reset complete` (`ResetPasswordPage` navigates here after a successful reset).
- `verified=1` → success banner `Email verified`.
- `verification_error=1` → error banner `Verification link invalid or expired`.

---

## 7. Authorization & Access Control

### Middleware aliases (`bootstrap/app.php`)

| Alias | Class | Behavior |
|---|---|---|
| `active` | `App\Http\Middleware\EnsureAccountIsActive` | If `$request->user()` exists and `! $user->is_active`, logs out, invalidates session, regenerates token and returns `401` `account_deactivated`. Passes when no user or active user. |
| `role:<role1>,<role2>,...` | `App\Http\Middleware\EnsureUserHasRole` | Returns `401 unauthenticated` if no user, `401 account_deactivated` if inactive, `403 forbidden` if `user.role` not in the allowed list. |

Available for future protected routes together with `auth:sanctum`.

### Policy and branch scoping (`App\Models\User`, `App\Policies\UserPolicy`)

- `User` mass assignment (`#[Fillable]`): only `name`, `email`, `phone`, `password`, `privacy_accepted_at`. `role`, `branch_id`, `is_active`, `email_verified_at` must be set explicitly by trusted server code (`forceFill` or property assignment), never from request input.
- `User::canAccessBranch(int $branchId)`:
  - `false` if `! is_active`.
  - `owner` → `true` (all branches).
  - `staff` → `true` only when `users.branch_id` equals `$branchId` (non-null).
  - `dentist` → `true` only if `$branchId` is in their `branch_dentist` pivot rows (`branches` relation).
  - `patient` → always `false` for clinic branch operations.
- `UserPolicy` (`Gate::policy(User::class, UserPolicy::class)`):
  - `viewOwn` → active and (`actor.id === target.id` or `owner`).
  - `updateOwnLoginProfile` → active and `actor.id === target.id` (each user manages their own login profile only).
  - `manageStaff` → active `owner` only.
  - `accessBranch` → delegates to `canAccessBranch`.

Tests in `backend/tests/Feature/Auth/RbacAndBranchAccessTest.php` cover role enum home paths, middleware role gating, policy rules and branch scoping. Current dashboard pages under `App.tsx` are role-guarded placeholders (`ProtectedRoute` + `DashboardLayout`) for future modules; role checks on the frontend are UX only and never replace backend enforcement.

### Audit trail safety

`App\Services\AuditLogger::record($event, $userId, $request, $context)` writes to `audit_logs` (`user_id`, `event`, `ip_address`, `user_agent` max 512 chars, `context` JSON, `created_at`). Context is restricted by convention to categorical scalars (`outcome`, `status`, `provider`, `role`, `method`, `stage`) — never passwords, reset tokens, session IDs, OAuth tokens or health/visit reasons.
