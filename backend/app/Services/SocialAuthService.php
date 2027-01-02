<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Exceptions\Auth\AuthFlowException;
use App\Models\SocialAccount;
use App\Models\User;
use App\Support\RedirectTarget;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirectResponse;

class SocialAuthService
{
    public const PROVIDERS = ['google', 'facebook', 'apple'];

    private const SESSION_REDIRECT = 'auth.social_intended_redirect';

    private const SESSION_PENDING = 'auth.pending_social';

    public function __construct(private AuditLogger $audit) {}

    public function isSupported(string $provider): bool
    {
        if (! in_array($provider, self::PROVIDERS, true)) {
            return false;
        }

        if ($provider === 'apple') {
            // Apple requires the SocialiteProviders Apple package (backend/AGENT.md §3).
            return class_exists('SocialiteProviders\\Apple\\Provider');
        }

        return true;
    }

    public function isConfigured(string $provider): bool
    {
        if (! $this->isSupported($provider)) {
            return false;
        }

        return filled(config("services.{$provider}.client_id"))
            && filled(config("services.{$provider}.client_secret"))
            && filled(config("services.{$provider}.redirect"));
    }

    /**
     * @return array{google: bool, facebook: bool, apple: bool}
     */
    public function availability(): array
    {
        return [
            'google' => $this->isConfigured('google'),
            'facebook' => $this->isConfigured('facebook'),
            'apple' => $this->isConfigured('apple'),
        ];
    }

    public function redirectToProvider(string $provider, ?string $redirectTarget, Request $request): SymfonyRedirectResponse
    {
        if (! $this->isConfigured($provider)) {
            return $this->toLoginWithError('provider_not_configured', $provider);
        }

        $safeTarget = RedirectTarget::sanitize($redirectTarget);
        $request->session()->put(self::SESSION_REDIRECT, $safeTarget);
        $request->session()->forget(self::SESSION_PENDING);

        $driver = Socialite::driver($provider);
        if ($provider === 'apple') {
            $driver->scopes(['email', 'name']);
        }

        return $driver->redirect();
    }

    public function handleCallback(string $provider, Request $request): SymfonyRedirectResponse
    {
        if (! $this->isConfigured($provider)) {
            return $this->toLoginWithError('provider_not_configured', $provider);
        }

        if ($request->filled('error')) {
            if ($request->hasSession()) {
                $request->session()->forget(self::SESSION_REDIRECT);
            }

            return $this->toLoginWithError('access_denied', $provider);
        }

        $intended = $request->hasSession() ? $request->session()->pull(self::SESSION_REDIRECT) : null;

        try {
            $oauthUser = Socialite::driver($provider)->user();
        } catch (InvalidStateException) {
            $this->audit->record('auth.social_login_failed', null, $request, [
                'provider' => $provider,
                'outcome' => 'invalid_state',
            ]);

            return $this->toLoginWithError('invalid_state', $provider);
        } catch (\Throwable) {
            // Never leak provider exception details, tokens, or internal messages to the browser.
            $this->audit->record('auth.social_login_failed', null, $request, [
                'provider' => $provider,
                'outcome' => 'provider_error',
            ]);

            return $this->toLoginWithError('oauth_failed', $provider);
        }

        $providerUserId = (string) ($oauthUser->getId() ?? '');
        if ($providerUserId === '') {
            $this->audit->record('auth.social_login_failed', null, $request, [
                'provider' => $provider,
                'outcome' => 'missing_provider_id',
            ]);

            return $this->toLoginWithError('oauth_failed', $provider);
        }

        $email = $oauthUser->getEmail();
        $email = $email !== null && trim($email) !== '' ? mb_strtolower(trim($email)) : null;
        $rawName = (string) ($oauthUser->getName() ?: $oauthUser->getNickname() ?: '');
        $name = trim(mb_substr($rawName, 0, 255));

        $linked = SocialAccount::query()
            ->with('user.branch')
            ->where('provider', $provider)
            ->where('provider_user_id', $providerUserId)
            ->first();

        if ($linked !== null) {
            return $this->loginLinkedAccount($linked, $intended, $provider, $request);
        }

        // Never auto-link by matching email alone and never create duplicate users
        // (backend/AGENT.md §3). The user must sign in to the existing account first.
        if ($email !== null && User::where('email', $email)->exists()) {
            $this->audit->record('auth.social_link_required', null, $request, [
                'provider' => $provider,
            ]);

            return $this->toLoginWithError('email_exists_link_required', $provider);
        }

        if (! $request->hasSession()) {
            return $this->toLoginWithError('session_required', $provider);
        }

        $request->session()->regenerate();
        $request->session()->put(self::SESSION_PENDING, [
            'provider' => $provider,
            'provider_user_id' => $providerUserId,
            'provider_email' => $email,
            'name' => $name,
            'redirect' => $intended,
        ]);

        return $this->toFrontend('/onboarding');
    }

    private function loginLinkedAccount(
        SocialAccount $linked,
        ?string $intended,
        string $provider,
        Request $request,
    ): SymfonyRedirectResponse {
        $user = $linked->user;

        if (! $user instanceof User || $user->role !== UserRole::Patient) {
            $this->audit->record('auth.social_login_blocked', $user?->id, $request, [
                'provider' => $provider,
                'outcome' => 'role_restricted',
            ]);

            return $this->toLoginWithError('role_restricted', $provider);
        }

        if (! $user->is_active) {
            $this->audit->record('auth.login_blocked_inactive', $user->id, $request);

            return $this->toLoginWithError('account_deactivated', $provider);
        }

        $this->loginSessionUser($request, $user);
        $this->audit->record('auth.login_succeeded', $user->id, $request, [
            'role' => $user->role->value,
            'method' => 'social',
            'provider' => $provider,
        ]);

        $target = RedirectTarget::forRole($intended, $user->role);

        return $this->toFrontend($target);
    }

    /**
     * Session-backed data used to pre-fill the social onboarding form (identity never from query string).
     *
     * @return array{provider: string, name: string, email: string|null}
     */
    public function pendingOnboarding(Request $request): array
    {
        $pending = $request->hasSession() ? $request->session()->get(self::SESSION_PENDING) : null;
        if (! is_array($pending)) {
            throw AuthFlowException::onboardingExpired();
        }

        return [
            'provider' => (string) ($pending['provider'] ?? ''),
            'name' => (string) ($pending['name'] ?? ''),
            'email' => isset($pending['provider_email']) && is_string($pending['provider_email']) ? $pending['provider_email'] : null,
        ];
    }

    public function cancelOnboarding(Request $request): void
    {
        if ($request->hasSession()) {
            $request->session()->forget(self::SESSION_PENDING);
        }
    }

    /**
     * Complete social sign-up after collecting missing patient info and privacy notice consent.
     * Creates exactly one patient User + SocialAccount inside a transaction (no duplicates).
     *
     * @param  array{name: string, email: string}  $data
     * @return array{user: User, redirect_to: string}
     */
    public function completeOnboarding(Request $request, array $data): array
    {
        $pending = $request->hasSession() ? $request->session()->get(self::SESSION_PENDING) : null;
        if (! is_array($pending)) {
            throw AuthFlowException::onboardingExpired();
        }

        $provider = (string) ($pending['provider'] ?? '');
        $providerUserId = (string) ($pending['provider_user_id'] ?? '');
        $intended = isset($pending['redirect']) && is_string($pending['redirect']) ? $pending['redirect'] : null;

        if ($provider === '' || $providerUserId === '') {
            throw AuthFlowException::onboardingExpired();
        }

        $email = mb_strtolower(trim($data['email']));
        $name = trim($data['name']);

        try {
            $user = DB::transaction(function () use ($provider, $providerUserId, $name, $email, $pending): User {
                $existingLink = SocialAccount::query()
                    ->with('user')
                    ->lockForUpdate()
                    ->where('provider', $provider)
                    ->where('provider_user_id', $providerUserId)
                    ->first();

                if ($existingLink !== null) {
                    $linkedUser = $existingLink->user;
                    if (! $linkedUser instanceof User || $linkedUser->role !== UserRole::Patient || ! $linkedUser->is_active) {
                        throw AuthFlowException::accountDeactivated();
                    }

                    return $linkedUser;
                }

                $existingEmail = User::where('email', $email)->lockForUpdate()->first();
                if ($existingEmail !== null) {
                    $this->audit->record('auth.social_link_required', $existingEmail->id, null, [
                        'provider' => $provider,
                        'stage' => 'onboarding',
                    ]);
                    throw ValidationException::withMessages([
                        'email' => ['An account with this email already exists. Please sign in with your email and password.'],
                    ]);
                }

                $user = new User;
                $user->name = $name;
                $user->email = $email;
                $user->password = null;
                $user->privacy_accepted_at = now();
                $user->role = UserRole::Patient;
                $user->branch_id = null;
                $user->is_active = true;
                $user->save();

                $user->socialAccounts()->create([
                    'provider' => $provider,
                    'provider_user_id' => $providerUserId,
                    'provider_email' => $pending['provider_email'] ?? null,
                ]);

                return $user;
            });
        } catch (QueryException $e) {
            // Unique constraint race (same email or same provider identity submitted concurrently).
            if ($this->isUniqueConstraintViolation($e)) {
                $existingLink = SocialAccount::with('user')->where('provider', $provider)->where('provider_user_id', $providerUserId)->first();
                if ($existingLink?->user instanceof User && $existingLink->user->is_active) {
                    $user = $existingLink->user;
                } else {
                    throw ValidationException::withMessages([
                        'email' => ['An account with this email already exists. Please sign in with your email and password.'],
                    ]);
                }
            } else {
                throw $e;
            }
        }

        $request->session()->forget(self::SESSION_PENDING);
        $this->loginSessionUser($request, $user);
        $user->loadMissing(['branch', 'branches']);

        if (! $user->hasVerifiedEmail() && $user->email) {
            $user->sendEmailVerificationNotification();
        }

        $this->audit->record('auth.social_registered', $user->id, $request, [
            'provider' => $provider,
            'role' => $user->role->value,
        ]);

        return [
            'user' => $user,
            'redirect_to' => RedirectTarget::forRole($intended, $user->role),
        ];
    }

    private function loginSessionUser(Request $request, User $user): void
    {
        Auth::guard('web')->login($user, false);
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }
    }

    private function isUniqueConstraintViolation(QueryException $e): bool
    {
        return in_array((string) ($e->errorInfo[0] ?? $e->getCode()), ['23000', '23505'], true);
    }

    private function toLoginWithError(string $code, string $provider): SymfonyRedirectResponse
    {
        $query = http_build_query([
            'social_error' => $code,
            'provider' => $provider,
        ]);

        return $this->toFrontend('/login?'.$query);
    }

    private function toFrontend(string $path): SymfonyRedirectResponse
    {
        $base = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');

        return new SymfonyRedirectResponse($base.$path);
    }
}
