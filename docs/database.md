# AURELIA Dental Clinic — Database Schema

Database engine: **MySQL 8.0** (`aurelia-mysql` container, Compose service `mysql`, database `aurelia`). Reachable inside Docker at `mysql:3306` and from the host at `localhost:3307` (credentials match `docker-compose.yml` and `backend/.env.example`).

PHPUnit tests never touch MySQL: `backend/phpunit.xml` forces `DB_CONNECTION=sqlite` and `DB_DATABASE=:memory:` (`force="true"` on both `<env>` and `<server>` entries so Docker's injected environment variables cannot override them).

Migrations are standard Laravel Schema Builder migrations under `backend/database/migrations/`. Run them inside the backend container:

```sh
docker compose exec backend php artisan migrate
# To also seed FAKE local development accounts (refused in production):
docker compose exec backend php artisan db:seed
```

Never run `migrate:fresh`, `db:wipe` or volume deletion without explicit approval.

---

## 1. Migration Status

All 8 migrations are applied (verified with `php artisan migrate:status`, batch 1 on local MySQL):

| Migration file | Tables affected |
|---|---|
| `0001_01_01_000000_create_users_table.php` | `users`, `password_reset_tokens`, `sessions` |
| `0001_01_01_000001_create_cache_table.php` | `cache`, `cache_locks` |
| `0001_01_01_000002_create_jobs_table.php` | `jobs`, `job_batches`, `failed_jobs` |
| `2027_01_01_000001_create_branches_table.php` | `branches` |
| `2027_01_01_000002_add_auth_fields_to_users_table.php` | Alters `users` (role, phone, branch FK, active flag, privacy consent; nullable password) |
| `2027_01_01_000003_create_branch_dentist_table.php` | `branch_dentist` |
| `2027_01_01_000004_create_social_accounts_table.php` | `social_accounts` |
| `2027_01_01_000005_create_audit_logs_table.php` | `audit_logs` |

Laravel's `migrations` bookkeeping table (`id`, `migration`, `batch`) is also created automatically.

### Intentional schema notes

- **No `personal_access_tokens` table.** Sanctum is used strictly for stateful cookie sessions (`SESSION_DRIVER=database`, rows in `sessions`). No personal access token migrations were published and the SPA never receives bearer tokens. If token-based API clients are ever added later, publish and run Sanctum's token migration deliberately.
- **`users` creation runs before `branches`.** Because `0001_01_01_000000` (`users`) runs before `2027_01_01_000001` (`branches`), the `users.branch_id` foreign key is added later in `2027_01_01_000002_add_auth_fields_to_users_table.php` via `Schema::table`, avoiding out-of-order FK failures.
- **No patient medical, booking or payment tables yet.** Only identity, session, branch, social-link, audit and Laravel infrastructure tables exist at this stage.

---

## 2. Entity Relationships

```text
branches 1 ──────── * users              (users.branch_id -> branches.id, ON DELETE RESTRICT, nullable)
branches * ──────── * users (dentists)   (via branch_dentist: cascade FKs, unique (branch_id, user_id))
users    1 ──────── * social_accounts    (social_accounts.user_id -> users.id, ON DELETE CASCADE)
users    1 ──────── * audit_logs         (audit_logs.user_id -> users.id, ON DELETE SET NULL, nullable)
```

- `sessions.user_id` is **indexed but intentionally has no foreign key constraint** (Laravel's default session migration). Code that deletes or deactivates users/sessions must clean `sessions` explicitly (see section 4). The session driver also auto-garbage-collects expired rows by `last_activity`.
- `password_reset_tokens.email` is the primary key and has **no foreign key** to `users` (Laravel's default broker table; cleaned on use or overwritten on re-request).

---

## 3. Table Schemas

Conventions: `id` = `BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY`; timestamps = `created_at` and `updated_at` `TIMESTAMP NULL`. Types below are Laravel's logical column types.

### `users`

| Column | Type | Nullable | Default | Indexes / Constraints | Notes |
|---|---|---|---|---|---|
| `id` | `bigint unsigned` | No | auto | PK | |
| `name` | `varchar(255)` | No | — | | Full name |
| `email` | `varchar(255)` | No | — | UNIQUE | Lowercase-normalized in auth flows |
| `email_verified_at` | `timestamp` | Yes | `NULL` | | Set only after signed link verification (or provisioning) |
| `password` | `varchar(255)` | **Yes** | `NULL` | | Nullable so social-only users have no password until they set one via reset flow. Hashed via `hashed` cast (bcrypt, `BCRYPT_ROUNDS=12` local, `4` tests). |
| `remember_token` | `varchar(100)` | Yes | `NULL` | | Rotated on password reset and account deactivation |
| `role` | `varchar(32)` | No | `'patient'` | INDEX | Values: `patient`, `dentist`, `staff`, `owner` (`App\Enums\UserRole`, cast to enum). Application-level string column, not MySQL ENUM. |
| `phone` | `varchar(32)` | Yes | `NULL` | | Optional contact field (unused by current auth endpoints) |
| `branch_id` | `bigint unsigned` | Yes | `NULL` | FK → `branches.id` **ON DELETE RESTRICT** | Staff's single assigned branch; `NULL` for patients, owner and multi-branch dentists |
| `is_active` | `boolean` (`tinyint(1)`) | No | `1` (`true`) | INDEX | Soft deactivation flag; `false` blocks login and terminates active sessions |
| `privacy_accepted_at` | `timestamp` | Yes | `NULL` | | Timestamp of privacy notice acceptance (RA 10173). Set at social onboarding; `NULL` for seeded/provisioned accounts unless explicitly set (the dev seeder sets it) |
| `created_at` | `timestamp` | Yes | `NULL` | | |
| `updated_at` | `timestamp` | Yes | `NULL` | | |

Eloquent guard (`App\Models\User`):
- Fillable: `name`, `email`, `phone`, `password`, `privacy_accepted_at` only. `role`, `branch_id`, `is_active` are **not** mass-assignable.
- Hidden in serialization: `password`, `remember_token` (and `UserResource` builds an explicit whitelist array).

Relationships: `branch()` (`BelongsTo` via `branch_id`), `branches()` (`BelongsToMany` via `branch_dentist` with timestamps), `socialAccounts()` (`HasMany`).

### `branches`

| Column | Type | Nullable | Default | Indexes / Constraints |
|---|---|---|---|---|
| `id` | `bigint unsigned` | No | auto | PK |
| `name` | `varchar(255)` | No | — | |
| `address` | `varchar(255)` | Yes | `NULL` | |
| `is_active` | `boolean` | No | `1` (`true`) | INDEX |
| `created_at`, `updated_at` | `timestamp` | Yes | `NULL` | |

Note: `branches` has **only** `name`, `address` and `is_active` for business data — there is **no `city` column** (city is part of `address` if present).

Relationships: `staff()` (`HasMany` `User` via `branch_id`), `dentists()` (`BelongsToMany` `User` via `branch_dentist` with timestamps).

### `branch_dentist`

Pivot table for dentists assigned to multiple branches.

| Column | Type | Nullable | Default | Indexes / Constraints |
|---|---|---|---|---|
| `id` | `bigint unsigned` | No | auto | PK |
| `branch_id` | `bigint unsigned` | No | — | FK → `branches.id` **ON DELETE CASCADE** |
| `user_id` | `bigint unsigned` | No | — | FK → `users.id` **ON DELETE CASCADE** |
| `created_at`, `updated_at` | `timestamp` | Yes | `NULL` | |

- **Unique composite constraint** on `(branch_id, user_id)` — a dentist cannot be assigned to the same branch twice.
- Index on `branch_id` / FK indexes provided by InnoDB; composite unique index serves `branch_id` lookups and pivot `where('branches.id', ...)` lookups on `user_id` via the FK index.

### `social_accounts`

Links a clinic user to an external OAuth identity.

| Column | Type | Nullable | Default | Indexes / Constraints |
|---|---|---|---|---|
| `id` | `bigint unsigned` | No | auto | PK |
| `user_id` | `bigint unsigned` | No | — | FK → `users.id` **ON DELETE CASCADE**, INDEX |
| `provider` | `varchar(32)` | No | — | Values in practice: `google`, `facebook`, `apple` |
| `provider_user_id` | `varchar(191)` | No | — | Provider's stable subject/user ID (191 chars fits InnoDB utf8mb4 composite index limit) |
| `provider_email` | `varchar(255)` | Yes | `NULL` | Email reported by provider at link time (informational only — identity is never matched by it) |
| `created_at`, `updated_at` | `timestamp` | Yes | `NULL` | |

- **Unique composite constraint** on `(provider, provider_user_id)` — the single source of truth for matching returning social users.
- **Never matched on `provider_email` or `users.email` alone** and never auto-linked to an existing `users` row by email. One user may link multiple providers (unique index is per user-provider-identity, and a user may have multiple `social_accounts` rows, one per distinct `(provider, provider_user_id)`).
- **OAuth access/refresh tokens are never persisted** in this table (no token columns), reducing credential-at-rest exposure. Only the stable `provider_user_id` is needed to recognize returning users.

### `audit_logs`

Append-only security and authentication event log.

| Column | Type | Nullable | Default | Indexes / Constraints |
|---|---|---|---|---|
| `id` | `bigint unsigned` | No | auto | PK |
| `user_id` | `bigint unsigned` | Yes | `NULL` | FK → `users.id` **ON DELETE SET NULL**, nullable (`foreignId(...)->nullable()->constrained()`) |
| `event` | `varchar(64)` | No | — | INDEX |
| `ip_address` | `varchar(45)` | Yes | `NULL` | IPv4 or IPv6 text (45 chars fits IPv6 max) |
| `user_agent` | `varchar(512)` | Yes | `NULL` | Truncated to 512 chars by `AuditLogger` |
| `context` | `json` | Yes | `NULL` | Categorical metadata only (never passwords, tokens, emails of failed logins or health details) |
| `created_at` | `timestamp` | Yes | `NULL` | INDEX |

- `updated_at` does **not** exist (`$table->timestamps()` is not used; only `created_at`).
- `App\Models\AuditLog` sets `public $timestamps = false`, `public const UPDATED_AT = null`, casts `context` to `array` and `created_at` to `datetime`, and blocks Eloquent updates and deletes (`updating` / `deleting` model hooks return `false`). Retention/archival, if ever needed, must be a dedicated policy decision.

Events currently recorded:
`auth.login_succeeded`, `auth.login_failed`, `auth.login_blocked_inactive`, `auth.logged_out`, `auth.password_reset_requested`, `auth.password_reset_succeeded`, `auth.password_reset_failed`, `auth.email_verified`, `auth.social_login_failed`, `auth.social_link_required`, `auth.social_login_blocked`, `auth.social_registered`.

`context` key examples (categorical only):
- `{ "outcome": "invalid_password" | "unknown_email" }` (`auth.login_failed`)
- `{ "role": "patient", "method": "password" | "social" }` (`auth.login_succeeded`, plus `"provider"` when social)
- `{ "status": "passwords.sent" | ... }` (`auth.password_reset_requested` / `auth.password_reset_failed`)
- `{ "provider": "google", "outcome": "invalid_state" | "provider_error" | "missing_provider_id" }` (`auth.social_login_failed`)
- `{ "provider": "google", "outcome": "role_restricted" }` (`auth.social_login_blocked`)
- `{ "provider": "google", "stage": "onboarding" }` (`auth.social_link_required` during onboarding)

### `password_reset_tokens`

Laravel's password broker table (defined in `0001_01_01_000000`).

| Column | Type | Nullable | Default | Indexes / Constraints |
|---|---|---|---|---|
| `email` | `varchar(255)` | No | — | **PRIMARY KEY** |
| `token` | `varchar(255)` | No | — | Broker-hashed token (hashed by Laravel's database token repository — raw token appears only in the emailed link) |
| `created_at` | `timestamp` | Yes | `NULL` | Used for 60-minute expiry and 60-second resend throttle (`config/auth.php` `passwords.users`) |

Single-use: deleted when `Password::reset()` succeeds or when replaced by a newer token for the same email.

### `sessions`

Database session store (`SESSION_DRIVER=database`, defined in `0001_01_01_000000`).

| Column | Type | Nullable | Default | Indexes / Constraints |
|---|---|---|---|---|
| `id` | `varchar(255)` | No | — | PRIMARY KEY (raw session ID; the `aurelia-session` cookie value is encrypted by Laravel's cookie middleware) |
| `user_id` | `bigint unsigned` | Yes | `NULL` | INDEX only — **no foreign key** |
| `ip_address` | `varchar(45)` | Yes | `NULL` | |
| `user_agent` | `text` | Yes | `NULL` | |
| `payload` | `longtext` | No | — | Base64-encoded serialized session attributes |
| `last_activity` | `integer` (`int`) | No | — | INDEX (Unix timestamp used for expiry/lifetime GC; `SESSION_LIFETIME=120` minutes) |

Explicit session-deletion call sites (because there is no FK cascade on `user_id`):
- Password reset (`AuthService::resetPassword`) — deletes all rows for `user_id`.
- Account deactivation (`AuthService::deactivate`) — deletes all rows for `user_id` inside a transaction (also sets `is_active = false` and rotates `remember_token`).
- Logout — invalidates only the current session row via Laravel's session store.

### `cache` and `cache_locks`

Laravel database cache store (`CACHE_STORE=database` locally).

- `cache`: `key` `varchar(255)` PK, `value` `mediumtext`, `expiration` `bigint` INDEX.
- `cache_locks`: `key` `varchar(255)` PK, `owner` `varchar(255)`, `expiration` `bigint` INDEX.

Also holds `Illuminate\Support\Facades\RateLimiter` counters — both the named `throttle:auth-*` / `throttle:social-oauth-*` route limiter buckets and `AuthService`'s `login:<sha1>` / `login-ip:<sha1>` failure buckets. (PHPUnit uses `CACHE_STORE=array` so tests isolate rate limits in memory.) Clearing the `cache` table (`php artisan cache:clear`) resets rate-limit counters and **does not** log out users, because sessions live in `sessions`.

### `jobs`, `job_batches`, `failed_jobs`

Standard Laravel database queue tables (`QUEUE_CONNECTION=database` locally). Currently all notifications (`ResetPassword`, `VerifyEmail`) are sent synchronously via Laravel's default notification channel (mail is `MAIL_MAILER=log` locally), so these tables exist for framework completeness and future queued jobs. Standard Laravel schema for all columns and indexes; see `0001_01_01_000002_create_jobs_table.php`.

---

## 4. Development Seed Data (Fake Data Only)

`backend/database/seeders/DatabaseSeeder.php` is guarded with `if (app()->isProduction()) { warn and return; }` and uses `firstOrCreate` (idempotent by email/branch name, not destructive — it does not wipe tables).

Branches:
- `Aurelia Test Branch — Makati` (`123 Sample Street, Makati City (Fake Address)`, `is_active = true`) — note the em dash (`—`, U+2014) in the name.
- `Aurelia Test Branch — Quezon City` (`456 Sample Avenue, Quezon City (Fake Address)`, `is_active = true`).

Users (all with password `Password123!`, `is_active = true`, `email_verified_at` set):

| Email | Role | `branch_id` | `branch_dentist` rows | `privacy_accepted_at` |
|---|---|---|---|---|
| `owner@example.test` | `owner` | `NULL` | none | set |
| `staff@example.test` | `staff` | Makati branch ID | none | set |
| `dentist@example.test` | `dentist` | `NULL` | both Makati and Quezon City branches | set |
| `patient@example.test` | `patient` | `NULL` | none | set |

For a real environment, do **not** use these seeded accounts; create the initial owner with `docker compose exec backend php artisan aurelia:create-owner` (interactive hidden password prompt) and provision staff/dentists through owner-only administration (to be built).

---

## 5. Privacy & Data Retention Notes (RA 10173 Alignment)

- Collected registration fields are limited to `name`, `email` and consent timestamp `privacy_accepted_at` (plus provider's `provider_user_id` link). No birthdate, phone or health details are collected during sign-up.
- Health/visit details are never placed in auth URLs, reset/verification links or `audit_logs.context`. Email verification hash is `sha1(email)` — a non-reversible digest used only for link matching — and reset tokens are single-use, broker-hashed and expire after 60 minutes.
- Passwords are bcrypt-hashed (never logged or serialized). Social provider tokens are not stored in the database.
- Account deactivation (`AuthService::deactivate`) preserves the row (`is_active = false`), revokes sessions and remember tokens; `audit_logs.user_id` uses `nullOnDelete` so security logs survive user deletion without retaining personal identifiers beyond IP/UA (which follow clinic retention policy). A self-service data deletion/anonymization workflow remains future work (see `LOGIN.md` Remaining Work).
