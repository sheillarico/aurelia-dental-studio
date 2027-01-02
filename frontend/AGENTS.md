# Frontend Instructions
Also follow the root `AGENTS.md`.

## 1. Stack
- React, TypeScript, Vite, Tailwind CSS (mobile-first)
- Check `package.json` before adding any library.

## 2. Design
- Read `DESIGN.md` before creating or changing UI. It is the source of truth for visual design.
- If it conflicts with accessibility or business rules, ask.

## 3. Code Conventions
- Organize code by feature, with shared components in one place.
- Use shadcn/ui primitives from `src/components/ui/` (configured in `components.json`, `@/*` alias) for buttons, inputs, labels, checkboxes, alerts, separators and cards; use `lucide-react` icons. Map semantic shadcn tokens to the `DESIGN.md` palette in `src/index.css`, never hardcode hex in components.
- Reuse existing components before creating new ones.
- Type all API data and avoid `any`.
- Keep API calls in a dedicated layer, not inside UI components.
- Preferred libraries, installed only after approval: TanStack Query for server data, React Hook Form with Zod for forms.
- Do not add a global state library without a clear need.
- Lazy load role dashboards.

## 4. Data and Security
- Access application data through the Laravel REST API. Use browser SDKs only where an integration requires them.
- Never place secrets in frontend code. Only public, restricted browser keys are allowed.
- Do not decide availability, prices or payment status in the frontend.
- A payment success redirect is not proof of payment.

## 5. Authentication and Access
- Use Sanctum session cookies with CSRF protection. Do not store tokens in `localStorage`.
- Redirect users by role after login.
- Use protected routes and show only each role's navigation.
- Hiding a page is not security. The backend enforces access.
- Social and phone login are for patients only.
- Return patients to their booking after login and refresh availability.
- Prompt patients without an email to add one.
- `/login` is the single shared sign-in page (`src/features/auth/LoginPage.tsx`). Do not add a registration page, tab or sign-up button and never call a registration endpoint. New patients register only through Google/Facebook/Apple OAuth followed by `/onboarding` (`OnboardingPage.tsx`).
- Route all API calls through `src/features/auth/api.ts` and `src/shared/api/client.ts` (which uses `src/shared/api/csrf.ts`): `credentials: 'include'`, fetch `/sanctum/csrf-cookie` before state-changing requests, send `X-XSRF-TOKEN` from the decoded `XSRF-TOKEN` cookie, and never store auth tokens in `localStorage`. `client.ts` retries once on 419 with a fresh CSRF cookie.
- Use `AuthProvider`/`useAuth` and `ProtectedRoute` (`allowedRoles`) for protected pages, lazy-load role dashboards, and sanitize post-login `redirect` targets with `resolvePostAuthTarget` in `src/features/auth/rbac.ts` (mirrors backend `App\Support\RedirectTarget`).
- Social sign-in navigates the browser to `/auth/{provider}/redirect?redirect=...` (proxied to Laravel by `vite.config.ts` with `changeOrigin: false` so Sanctum stateful checks work). Keep the three social buttons directly accessible on `/login`; when a provider lacks server credentials, `/auth/{provider}/redirect` redirects back to `/login?social_error=provider_not_configured&provider=...`. Show `social_error` codes with friendly messages (`socialErrors.ts`) and strip one-time query params from the URL after showing them. `GET /api/auth/providers` is available for callers that need to check server-side provider configuration, but never fake or simulate a social login.

## 6. UI Behavior
- Show the selected branch clearly.
- Show price, deposit and cancellation policy before booking confirmation.
- Never update booking or payment status optimistically.
- Tell AI chat users it is AI and not to enter personal health information.
- Show the branch address if Google Maps fails.

## 7. Definition of Done
- Screens have loading, empty, success and error states.
- Screens work on mobile, tablet, desktop and by keyboard.
- The UI follows `DESIGN.md`.
- Lint, type checks, build and any frontend tests pass.