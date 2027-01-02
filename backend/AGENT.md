<laravel-boost-guidelines>
# Laravel Application

This repository contains a Laravel application. Complete the following setup before working on the user's request.

## Prerequisites

Verify that PHP and Composer are available:

```sh
php -v
composer -V
```

If either command is unavailable, detect the user's operating system and install the prerequisites with the appropriate command:

macOS:

```sh
/bin/bash -c "$(curl -fsSL https://php.new/install/mac/8.5)"
```

Windows PowerShell:

```powershell
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://php.new/install/windows/8.5'))
```

Linux:

```sh
/bin/bash -c "$(curl -fsSL https://php.new/install/linux/8.5)"
```

After installation, ask the user to restart their terminal. If the agent needs the restarted shell to continue, ask the user to reopen their terminal and rerun their original prompt.

## Agent Setup

Install Laravel Boost from the application root before making application changes:

```sh
composer require laravel/boost --dev
php artisan boost:install
```

Boost replaces these bootstrap instructions with guidelines tailored to the application. After installation, read `AGENTS.md` again and continue with the user's original request using the generated guidelines.
</laravel-boost-guidelines>

# Backend Instructions
Also follow the root `AGENTS.md`.

## 1. Stack and Architecture
- PHP, Laravel REST API, Sanctum, Socialite, MySQL
- Laravel handles business logic, authentication, authorization, validation, availability and payment verification.
- Keep controllers thin. Use Form Requests, Policies and service or action classes.
- Use API Resources and a consistent JSON error format.
- Add new migrations instead of editing applied ones.

## 2. Branch Scoping
- Appointments, schedules, holidays, payments and treatment records belong to a branch.
- Only the owner assigns staff and dentists. Staff have one branch. Dentists may have several.
- Patient accounts are shared. Staff see a patient only if that patient has an appointment at their branch, and see only that branch's data.
- Dentists see only patients assigned to them, with records limited to the dentist's branches.
- The owner can view all branches or filter by one.
- Derive access from the authenticated user. Never trust a `branch_id` from the frontend for authorization.
- Apply scoping to lists, single records, searches, calendars, exports, reports and notifications.
- Enforce it in queries and Policies. Changing an ID must never expose another branch's or patient's data.
- Background jobs and webhooks take the branch from the related record.

## 3. Authentication

### Core
- Laravel and Sanctum are the source of truth for users, roles and sessions.
- Use Sanctum cookie-based SPA authentication with CSRF protection.
- Public registration creates patient accounts only.

### Email and Password
- Registration: full name, email, password and confirmation.
- Include login, logout, forgot and reset password, email verification and "Remember me".
- Do not use Firebase for email or passwords.
- Do not reveal whether an email is registered.
- Reset links expire and work only once.

### Social Login (Patients Only)
- Google first, then Facebook and Apple, using Laravel Socialite. Apple needs an additional provider package.
- Use standard Facebook Login, not Facebook Login for Business.
- Validate OAuth callbacks.
- Identify accounts by provider and provider user ID in a `social_accounts` table.
- Never link accounts just because emails match. The user must first log in to the existing account.
- If a provider returns no email, ask for one and verify it.
- Accept Apple private relay emails and save the name on first authorization.
- Social-only users can set a password through the reset flow.
- Do not allow removal of a user's only login method.
- Social registration must accept the privacy notice.

### Phone OTP (Patients Only)
- Use Firebase only for phone sign-in and SMS OTP.
- Verify the Firebase ID token before creating a Sanctum session.
- Phone registration requires full name and privacy notice acceptance.
- Link a phone number to an existing account only while that user is logged in.
- Normalize to E.164 (+63). Limit OTP requests and restrict SMS regions.

### Staff, Dentist and Owner
- Email and password only.
- The owner invites staff and dentists, who set their own passwords.
- Create the first owner through a secure Artisan command.
- Deactivation immediately ends sessions, including remembered logins.

## 4. Booking Rules
- Timezone is `Asia/Manila`.
- Hours, slot interval, buffer, hold time, deposits and cancellation cutoff are configurable.
- Only the owner edits settings. Hours and holidays are per branch, deposits per service, and other booking settings apply to all branches.
- Defaults: 30-minute interval, 10-minute buffer, 15-minute hold, 24-hour cutoff.
- Appointments must fit within branch hours and the dentist's schedule at that branch.
- A dentist can never have overlapping appointments, including across branches. Availability checks must not reveal other branches' booking details.
- Create and reschedule inside a transaction, locking the dentist row before checking overlaps.
- `confirmed` and unexpired `pending` appointments block slots.
- Expired holds become `cancelled` and release the slot.
- If payment arrives after expiry, confirm only if the slot is free. Otherwise flag it for rescheduling or refund.
- Services requiring assessment are booked as a consultation first.
- Rescheduling keeps history and deposits. Moving branches requires the owner, or cancelling and rebooking.
- Patients must contact the branch after the cutoff.
- If a dentist becomes unavailable, flag affected appointments. Do not silently cancel or reassign them.
- Walk-ins and phone bookings follow the same overlap rules and can have a patient record without a login.

## 5. Appointment Statuses
- `pending` → `confirmed` or `cancelled`
- `confirmed` → `completed`, `cancelled` or `no_show`
- Other statuses are final, except for an owner correction with a recorded reason.
- The system may change an expired hold from `cancelled` to `confirmed` after a verified late payment, only if the slot is free.
- Record arrival as an `arrived_at` timestamp, not a status.
- Record who changed a status and when.

## 6. Payments
- Keep payment status separate from appointment status.
- Statuses: `unpaid`, `pending`, `partially_paid`, `paid`, `failed`, `refunded`.
- Store amounts as integer centavos (PHP) and calculate them here.
- Verify the `Paymongo-Signature` header using the raw request body.
- Process each webhook event only once.
- A success-page redirect is not proof of payment.
- Deposits are refundable if the clinic cancels or the patient cancels before the cutoff. Otherwise they are forfeited unless the owner overrides.
- Only the owner issues refunds.
- Record who processed each manual payment or refund.

## 7. Treatment History and Reviews
- A treatment record has date, branch, dentist, service, procedure notes, tooth or area and follow-up advice.
- Dentists create and edit records only for their assigned appointments. Patients cannot edit them.
- Keep edit history and log who viewed or changed records. No permanent deletion from the UI.
- Only patients with a `completed` appointment can review it, once per appointment.
- A review has a 1-5 rating, comment and consent to publish.
- The owner approves or hides reviews but cannot rewrite them.
- Publish only approved reviews, using first name and last initial.

## 8. AI Dental Assistant (Gemini)
- Answer questions about services, branches, hours, prices and booking, using only approved database content for clinic facts.
- Never diagnose, prescribe or promise results. Direct dental concerns to a consultation.
- For severe swelling, uncontrolled bleeding, facial trauma or difficulty breathing or swallowing, advise emergency care immediately.
- No access to patient records. It cannot create or change appointments.
- Call Gemini only from the backend. Rate-limit it and limit message length.
- Do not store chats by default.
- Use a paid tier in production and review its data terms.

## 9. Analytics and Integrations
- Owner analytics support branch and date filters: appointments by status, revenue, refunds, no-show and cancellation rates, popular services, dentist utilization, new and returning patients, and ratings.
- Staff get only today's counts for their branch.
- Revenue comes from recorded payments, net of refunds.
- Send verification, reset, invitation, confirmation, reminder, cancellation and receipt emails through Resend using queues. Verify the sending domain.
- Verify reCAPTCHA tokens for registration, repeated failed logins, password reset, contact form and AI chat.
- Booking must still work if Maps or Gemini fails.
- Use separate development and production keys, including PayMongo test keys outside production.
- Document Apple client secret renewal. Apple web login requires HTTPS and a developer account.

## 10. Security
- Encrypt clinical notes at rest.
- Rate-limit login, registration, reset, verification and booking.

## 11. Testing
- Authentication methods and account linking
- Role permissions and branch isolation, including direct access by ID
- Treatment record access and review eligibility
- Double-booking, including concurrent and cross-branch cases
- Hold expiry, late payments and status transitions
- Webhook verification and duplicate events
- Analytics calculations
- AI safety and emergency responses

Mock external services. Run relevant tests after changes.

## 12. Definition of Done
- Input is validated by Form Requests, and access is enforced by Policies with branch scoping.
- Business logic is in service classes, and responses use API Resources.
- Related writes use transactions.
- Lists are paginated, use eager loading and avoid repeated queries.
- Emails and slow work run in queued jobs that are safe to retry.
- Sensitive actions are recorded in the audit log.
- Feature tests cover success, invalid input and unauthorized access.