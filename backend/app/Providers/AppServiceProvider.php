<?php

namespace App\Providers;

use App\Models\User;
use App\Policies\UserPolicy;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        JsonResource::withoutWrapping();

        Password::defaults(fn () => Password::min(10)->letters()->numbers());

        Gate::policy(User::class, UserPolicy::class);

        ResetPassword::createUrlUsing(fn (object $notifiable, string $token): string => rtrim((string) config('app.frontend_url'), '/').'/reset-password?'.http_build_query([
            'token' => $token,
            'email' => $notifiable->getEmailForPasswordReset(),
        ]));

        VerifyEmail::createUrlUsing(fn (object $notifiable): string => URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(60),
            [
                'id' => $notifiable->getKey(),
                'hash' => sha1($notifiable->getEmailForVerification()),
            ],
        ));

        // Named rate limiters so each route has its own isolated counter. Bare "throttle:N,1"
        // keys only by user ID (when authenticated) or domain|IP (when guest), which makes
        // unrelated routes share one bucket (e.g. /me exhausting /logout or /providers blocking forgot-password).
        RateLimiter::for('auth-providers', fn (Request $request) => Limit::perMinute(60)
            ->by('providers|'.$request->ip()));
        RateLimiter::for('auth-login', fn (Request $request) => Limit::perMinute(10)
            ->by('login|'.$request->ip()));
        RateLimiter::for('auth-forgot-password', fn (Request $request) => Limit::perMinute(5)
            ->by('forgot-password|'.$request->ip()));
        RateLimiter::for('auth-reset-password', fn (Request $request) => Limit::perMinute(10)
            ->by('reset-password|'.$request->ip()));
        RateLimiter::for('auth-verify-email', fn (Request $request) => Limit::perMinute(6)
            ->by('verify-email|'.$request->ip()));
        RateLimiter::for('auth-me', fn (Request $request) => Limit::perMinute(60)
            ->by('me|'.($request->user()?->getAuthIdentifier() ?? $request->ip())));
        RateLimiter::for('auth-logout', fn (Request $request) => Limit::perMinute(30)
            ->by('logout|'.($request->user()?->getAuthIdentifier() ?? $request->ip())));
        RateLimiter::for('auth-onboarding', fn (Request $request) => Limit::perMinute(20)
            ->by('onboarding|'.($request->user()?->getAuthIdentifier() ?? $request->ip())));
        RateLimiter::for('auth-email-verification', fn (Request $request) => Limit::perMinute(6)
            ->by('email-verification|'.($request->user()?->getAuthIdentifier() ?? $request->ip())));
        RateLimiter::for('social-oauth-redirect', fn (Request $request) => Limit::perMinute(20)
            ->by('social-redirect|'.$request->ip()));
        RateLimiter::for('social-oauth-callback', fn (Request $request) => Limit::perMinute(20)
            ->by('social-callback|'.$request->ip()));
    }
}
