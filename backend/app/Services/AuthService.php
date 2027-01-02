<?php

namespace App\Services;

use App\Exceptions\Auth\AuthFlowException;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AuthService
{
    private const MAX_FAILED_PER_EMAIL_IP = 5;

    private const MAX_FAILED_PER_IP = 30;

    private const DECAY_SECONDS = 60;

    // Precomputed bcrypt hash used only to equalize timing when user/password is absent.
    private const DUMMY_HASH = '$2y$12$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG';

    public function __construct(private AuditLogger $audit) {}

    /**
     * Verify email/password credentials and open a Sanctum stateful session.
     * Generic invalid_credentials is returned for both unknown email and wrong password.
     */
    public function attemptLogin(Request $request, string $email, string $password, bool $remember): User
    {
        $email = mb_strtolower(trim($email));
        $ip = $request->ip() ?? 'unknown';
        $primaryKey = 'login:'.sha1($email.'|'.$ip);
        $ipKey = 'login-ip:'.sha1($ip);

        if (RateLimiter::tooManyAttempts($primaryKey, self::MAX_FAILED_PER_EMAIL_IP)
            || RateLimiter::tooManyAttempts($ipKey, self::MAX_FAILED_PER_IP)) {
            $retryAfter = max(
                RateLimiter::availableIn($primaryKey),
                RateLimiter::availableIn($ipKey),
            );
            throw AuthFlowException::tooManyAttempts($retryAfter);
        }

        $user = User::where('email', $email)->first();
        $hash = $user?->password;

        $passwordValid = is_string($hash) && $hash !== ''
            ? Hash::check($password, $hash)
            : Hash::check($password, self::DUMMY_HASH) && false;

        if (! $user instanceof User || ! $passwordValid) {
            RateLimiter::hit($primaryKey, self::DECAY_SECONDS);
            RateLimiter::hit($ipKey, self::DECAY_SECONDS);
            $this->audit->record('auth.login_failed', $user?->id, $request, [
                'outcome' => $user instanceof User ? 'invalid_password' : 'unknown_email',
            ]);

            throw AuthFlowException::invalidCredentials();
        }

        if (! $user->is_active) {
            $this->audit->record('auth.login_blocked_inactive', $user->id, $request);

            throw AuthFlowException::accountDeactivated();
        }

        Auth::guard('web')->login($user, $remember);
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        RateLimiter::clear($primaryKey);
        RateLimiter::clear($ipKey);

        $user->loadMissing(['branch', 'branches']);
        $this->audit->record('auth.login_succeeded', $user->id, $request, [
            'role' => $user->role->value,
            'method' => 'password',
        ]);

        return $user;
    }

    public function loginSessionUser(Request $request, User $user): void
    {
        Auth::guard('web')->login($user, false);
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }
    }

    public function logout(Request $request): void
    {
        $userId = $request->user()?->id;
        $this->audit->record('auth.logged_out', $userId !== null ? (int) $userId : null, $request);

        Auth::guard('web')->logout();
        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }
    }

    /**
     * Deactivate an account and immediately terminate all sessions and remembered logins.
     */
    public function deactivate(User $user): void
    {
        DB::transaction(function () use ($user): void {
            $user->forceFill([
                'is_active' => false,
                'remember_token' => Str::random(60),
            ])->save();

            DB::table('sessions')->where('user_id', $user->id)->delete();
        });
    }

    /**
     * Always report a generic result so reset requests never reveal registered emails.
     */
    public function sendPasswordResetLink(string $email, Request $request): void
    {
        $normalized = mb_strtolower(trim($email));
        $status = Password::sendResetLink(['email' => $normalized]);

        $this->audit->record('auth.password_reset_requested', null, $request, [
            'status' => (string) $status,
        ]);
    }

    /**
     * Reset password with a single-use, expiring broker token and revoke other sessions.
     */
    public function resetPassword(string $email, string $token, string $password, Request $request): void
    {
        $normalized = mb_strtolower(trim($email));

        $status = Password::reset(
            [
                'email' => $normalized,
                'token' => $token,
                'password' => $password,
                'password_confirmation' => $password,
            ],
            function (User $user, string $plainPassword) use ($request): void {
                $user->forceFill([
                    'password' => $plainPassword,
                    'remember_token' => Str::random(60),
                ])->save();

                DB::table('sessions')->where('user_id', $user->id)->delete();

                event(new PasswordReset($user));
                $this->audit->record('auth.password_reset_succeeded', $user->id, $request);
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            $this->audit->record('auth.password_reset_failed', null, $request, ['status' => (string) $status]);
            throw AuthFlowException::invalidResetToken();
        }
    }
}
