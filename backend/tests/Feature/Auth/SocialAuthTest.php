<?php

namespace Tests\Feature\Auth;

use App\Enums\UserRole;
use App\Models\Branch;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Testing\TestResponse;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;
use Laravel\Socialite\Two\User as SocialiteUser;
use Tests\TestCase;

class SocialAuthTest extends TestCase
{
    use RefreshDatabase;

    private function configureProvider(string $provider): void
    {
        config([
            "services.{$provider}.client_id" => "{$provider}-client-id",
            "services.{$provider}.client_secret" => "{$provider}-client-secret",
            "services.{$provider}.redirect" => "http://localhost:8000/auth/{$provider}/callback",
        ]);
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function fakeCallback(string $provider, array $attributes): TestResponse
    {
        Socialite::fake($provider, SocialiteUser::fake($attributes));

        return $this->get("/auth/{$provider}/callback");
    }

    public function test_providers_endpoint_reports_real_backend_configuration_honestly(): void
    {
        $this->getJson('/api/auth/providers')
            ->assertOk()
            ->assertExactJson([
                'providers' => ['google' => false, 'facebook' => false, 'apple' => false],
            ]);

        config([
            'services.google.client_id' => 'g-id',
            'services.google.client_secret' => 'g-secret',
            'services.google.redirect' => 'http://localhost:8000/auth/google/callback',
            'services.facebook.client_id' => 'f-id',
            'services.facebook.client_secret' => null,
            'services.facebook.redirect' => 'http://localhost:8000/auth/facebook/callback',
            'services.apple.client_id' => 'a-id',
            'services.apple.client_secret' => 'a-secret',
            'services.apple.redirect' => 'http://localhost:8000/auth/apple/callback',
        ]);

        // Apple requires the SocialiteProviders Apple package which is not installed; facebook lacks secret.
        $this->getJson('/api/auth/providers')
            ->assertOk()
            ->assertExactJson([
                'providers' => ['google' => true, 'facebook' => false, 'apple' => false],
            ]);
    }

    public function test_unconfigured_or_unsupported_provider_redirect_returns_honestly_to_login(): void
    {
        $this->get('/auth/google/redirect')
            ->assertRedirect('http://localhost:5173/login?social_error=provider_not_configured&provider=google');

        $this->get('/auth/apple/redirect')
            ->assertRedirect('http://localhost:5173/login?social_error=provider_not_configured&provider=apple');

        // Callback for unconfigured provider also never tries to exchange tokens.
        $this->get('/auth/google/callback?code=fake-code&state=abc')
            ->assertRedirect('http://localhost:5173/login?social_error=provider_not_configured&provider=google');

        $this->get('/auth/twitter/redirect')->assertNotFound();
        $this->get('/auth/twitter/callback')->assertNotFound();

        $this->assertSame(0, User::count());
    }

    public function test_configured_provider_redirect_starts_real_oauth_flow_and_stores_sanitized_redirect(): void
    {
        $this->configureProvider('google');
        Socialite::fake('google', SocialiteUser::fake());

        $response = $this->get('/auth/google/redirect?redirect='.urlencode('/my/appointments?branch=3'));
        $response->assertRedirect('https://socialite.fake/google/authorize');

        // Unsafe external redirect target is not stored for post-callback navigation.
        $this->get('/auth/google/redirect?redirect='.urlencode('https://evil.example.com/steal'))
            ->assertRedirect('https://socialite.fake/google/authorize');

        $this->assertSame(0, User::count());
    }

    public function test_new_social_user_goes_to_onboarding_without_creating_user_and_completes_as_patient_only(): void
    {
        Notification::fake();
        $this->configureProvider('google');
        $this->configureProvider('facebook');

        // Pre-seed an unrelated branch to test that branch_id cannot be injected into patient signup.
        $branch = Branch::factory()->create();

        $start = $this->get('/auth/google/redirect?redirect='.urlencode('/my/appointments'));
        $this->rememberCookies($start);

        $callback = $this->fakeCallback('google', [
            'id' => 'google-uid-1001',
            'email' => 'NewSocial@Example.test',
            'name' => 'New Social Patient',
        ]);
        $callback->assertRedirect('http://localhost:5173/onboarding');
        $this->rememberCookies($callback);
        $this->assertSame(0, User::count());
        $this->assertSame(0, SocialAccount::count());

        // Prefill endpoint exposes only safe fields, never provider_user_id.
        $prefill = $this->stateful()->getJson('/api/auth/onboarding');
        $prefill->assertOk()
            ->assertJsonPath('onboarding.provider', 'google')
            ->assertJsonPath('onboarding.name', 'New Social Patient')
            ->assertJsonPath('onboarding.email', 'newsocial@example.test');

        $this->assertSame([
            'provider' => 'google',
            'name' => 'New Social Patient',
            'email' => 'newsocial@example.test',
        ], $prefill->json('onboarding'));

        // Validation failures never create a user or consume pending session.
        $this->stateful()->postJson('/api/auth/onboarding', [
            'name' => '',
            'email' => 'newpatient@example.test',
            'privacy_notice_accepted' => true,
        ])->assertStatus(422)->assertJsonPath('code', 'validation_failed')->assertJsonValidationErrors(['name']);

        $this->stateful()->postJson('/api/auth/onboarding', [
            'name' => 'New Social Patient',
            'email' => 'newpatient@example.test',
            'privacy_notice_accepted' => false,
        ])->assertStatus(422)->assertJsonValidationErrors(['privacy_notice_accepted']);

        $this->stateful()->postJson('/api/auth/onboarding', [
            'name' => 'New Social Patient',
            'email' => '',
            'privacy_notice_accepted' => true,
        ])->assertStatus(422)->assertJsonValidationErrors(['email']);

        $this->assertSame(0, User::count());
        $this->assertSame(0, SocialAccount::count());

        // Valid completion ignores injected privileged fields.
        $complete = $this->stateful()->postJson('/api/auth/onboarding', [
            'name' => '  New Social Patient  ',
            'email' => 'NewPatient@Example.test',
            'privacy_notice_accepted' => true,
            'role' => 'owner',
            'branch_id' => $branch->id,
            'is_active' => false,
            'email_verified_at' => now()->toIso8601String(),
        ]);

        $complete->assertCreated()
            ->assertJsonPath('user.email', 'newpatient@example.test')
            ->assertJsonPath('user.name', 'New Social Patient')
            ->assertJsonPath('user.role', 'patient')
            ->assertJsonPath('user.branch_id', null)
            ->assertJsonPath('user.email_verified_at', null)
            ->assertJsonPath('redirect_to', '/my/appointments');

        $this->rememberCookies($complete);

        $user = User::where('email', 'newpatient@example.test')->sole();
        $this->assertSame(UserRole::Patient, $user->role);
        $this->assertNull($user->branch_id);
        $this->assertTrue($user->is_active);
        $this->assertNull($user->password);
        $this->assertNull($user->email_verified_at);
        $this->assertNotNull($user->privacy_accepted_at);

        $this->assertDatabaseHas('social_accounts', [
            'user_id' => $user->id,
            'provider' => 'google',
            'provider_user_id' => 'google-uid-1001',
            'provider_email' => 'newsocial@example.test',
        ]);
        $this->assertSame(1, User::count());
        $this->assertSame(1, SocialAccount::count());

        Notification::assertSentTo($user, VerifyEmail::class);
        $this->assertDatabaseHas('audit_logs', ['user_id' => $user->id, 'event' => 'auth.social_registered']);

        // Authenticated session established immediately after onboarding.
        $this->stateful()->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('redirect_to', '/my/appointments');

        // Pending onboarding session was consumed — replaying POST cannot create a duplicate.
        $this->clearCookieJar();
        $this->stateful()->postJson('/api/auth/onboarding', [
            'name' => 'Retry Person',
            'email' => 'othernew@example.test',
            'privacy_notice_accepted' => true,
        ])->assertStatus(401)->assertJsonPath('code', 'onboarding_session_expired');

        $this->assertSame(1, User::count());
        $this->assertSame(1, SocialAccount::count());
    }

    public function test_social_onboarding_rejects_email_that_appears_before_submission_without_500_or_duplicate(): void
    {
        $this->configureProvider('google');

        $callback = $this->fakeCallback('google', [
            'id' => 'google-uid-2002',
            'email' => 'available-at-callback@example.test',
            'name' => 'Pending Person',
        ]);
        $callback->assertRedirect('http://localhost:5173/onboarding');
        $this->rememberCookies($callback);

        // Another account claims the email between GET onboarding and POST onboarding.
        $other = User::factory()->patient()->create(['email' => 'taken-now@example.test']);

        $response = $this->stateful()->postJson('/api/auth/onboarding', [
            'name' => 'Pending Person',
            'email' => 'taken-now@example.test',
            'privacy_notice_accepted' => true,
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('code', 'validation_failed')
            ->assertJsonValidationErrors(['email']);

        // Only the pre-existing account exists — no second user or social link was created.
        $this->assertSame(1, User::count());
        $this->assertSame(0, SocialAccount::count());
        $this->assertSame($other->id, (int) User::where('email', 'taken-now@example.test')->sole()->id);
    }

    public function test_expired_onboarding_session_and_cancel_flow_behave_cleanly(): void
    {
        $this->configureProvider('facebook');

        $this->stateful()->getJson('/api/auth/onboarding')
            ->assertStatus(401)
            ->assertJsonPath('code', 'onboarding_session_expired');

        $this->stateful()->postJson('/api/auth/onboarding', [
            'name' => 'Ghost',
            'email' => 'ghost@example.test',
            'privacy_notice_accepted' => true,
        ])->assertStatus(401)->assertJsonPath('code', 'onboarding_session_expired');

        $callback = $this->fakeCallback('facebook', [
            'id' => 'fb-uid-3003',
            'email' => 'fbuser@example.test',
            'name' => 'FB User',
        ]);
        $callback->assertRedirect('http://localhost:5173/onboarding');
        $this->rememberCookies($callback);

        $this->stateful()->getJson('/api/auth/onboarding')->assertOk();
        $this->stateful()->postJson('/api/auth/onboarding/cancel')->assertOk();
        $this->stateful()->getJson('/api/auth/onboarding')
            ->assertStatus(401)
            ->assertJsonPath('code', 'onboarding_session_expired');

        $this->assertSame(0, User::count());
    }

    public function test_missing_provider_email_requires_user_supplied_email_at_onboarding(): void
    {
        Notification::fake();
        $this->configureProvider('google');

        $callback = $this->fakeCallback('google', [
            'id' => 'google-no-email-1',
            'email' => null,
            'name' => 'Private Relay User',
        ]);
        $callback->assertRedirect('http://localhost:5173/onboarding');
        $this->rememberCookies($callback);

        $prefill = $this->stateful()->getJson('/api/auth/onboarding');
        $prefill->assertOk()->assertJsonPath('onboarding.email', null);

        $this->stateful()->postJson('/api/auth/onboarding', [
            'name' => 'Private Relay User',
            'email' => '',
            'privacy_notice_accepted' => true,
        ])->assertStatus(422)->assertJsonValidationErrors(['email']);

        $this->stateful()->postJson('/api/auth/onboarding', [
            'name' => 'Private Relay User',
            'email' => 'my-real-email@example.test',
            'privacy_notice_accepted' => true,
        ])->assertCreated()->assertJsonPath('user.email', 'my-real-email@example.test');

        $this->assertDatabaseHas('social_accounts', [
            'provider' => 'google',
            'provider_user_id' => 'google-no-email-1',
            'provider_email' => null,
        ]);
    }

    public function test_existing_linked_social_identity_logs_in_same_user_without_duplicate(): void
    {
        $this->configureProvider('google');

        $patient = User::factory()->patient()->create(['email' => 'linked@example.test']);
        SocialAccount::create([
            'user_id' => $patient->id,
            'provider' => 'google',
            'provider_user_id' => 'google-linked-777',
            'provider_email' => 'old-email-at-google@example.test',
        ]);

        // Provider email changed on Google's side — identity still matched by provider_user_id.
        $start = $this->get('/auth/google/redirect?redirect='.urlencode('/owner'));
        $this->rememberCookies($start);

        $callback = $this->fakeCallback('google', [
            'id' => 'google-linked-777',
            'email' => 'brand-new-address@gmail.com',
            'name' => 'Linked Person',
        ]);

        // Intended target '/owner' is outside patient scope -> falls back to '/my/appointments'.
        $callback->assertRedirect('http://localhost:5173/my/appointments');
        $this->rememberCookies($callback);

        $this->assertSame(1, User::count());
        $this->assertSame(1, SocialAccount::count());

        $this->stateful()->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.id', $patient->id);
    }

    public function test_social_login_is_patient_only_and_rejects_non_patient_and_deactivated_linked_accounts(): void
    {
        $this->configureProvider('google');

        $staff = User::factory()->staff()->create();
        SocialAccount::create([
            'user_id' => $staff->id,
            'provider' => 'google',
            'provider_user_id' => 'google-staff-id',
            'provider_email' => null,
        ]);

        $this->fakeCallback('google', [
            'id' => 'google-staff-id',
            'email' => $staff->email,
            'name' => 'Staff User',
        ])->assertRedirect('http://localhost:5173/login?social_error=role_restricted&provider=google');

        $this->assertGuest('web');

        $inactive = User::factory()->patient()->inactive()->create();
        SocialAccount::create([
            'user_id' => $inactive->id,
            'provider' => 'google',
            'provider_user_id' => 'google-inactive-id',
            'provider_email' => null,
        ]);

        $this->fakeCallback('google', [
            'id' => 'google-inactive-id',
            'email' => $inactive->email,
            'name' => 'Inactive User',
        ])->assertRedirect('http://localhost:5173/login?social_error=account_deactivated&provider=google');

        $this->assertGuest('web');
        $this->assertSame(2, User::count());
    }

    public function test_matching_email_never_auto_links_and_never_creates_duplicate_account(): void
    {
        $this->configureProvider('google');
        $existing = User::factory()->patient()->create(['email' => 'existing@example.test']);

        $response = $this->fakeCallback('google', [
            'id' => 'google-unlinked-stranger-id',
            'email' => 'Existing@Example.test',
            'name' => 'Existing Email Holder',
        ]);

        $response->assertRedirect('http://localhost:5173/login?social_error=email_exists_link_required&provider=google');
        $this->assertSame(1, User::count());
        $this->assertSame(0, SocialAccount::count());
        $this->assertGuest('web');

        // Also no pending onboarding session is created for an email collision.
        $this->stateful()->getJson('/api/auth/onboarding')
            ->assertStatus(401)
            ->assertJsonPath('code', 'onboarding_session_expired');
        $this->assertNotNull($existing->fresh());
    }

    public function test_oauth_error_callback_invalid_state_and_provider_exceptions_redirect_friendly_without_leaks(): void
    {
        $this->configureProvider('google');

        $this->get('/auth/google/callback?error=access_denied&error_description=User+denied')
            ->assertRedirect('http://localhost:5173/login?social_error=access_denied&provider=google');

        Socialite::fake('google', fn () => throw new InvalidStateException('state mismatch details'));
        $stateFail = $this->get('/auth/google/callback?code=x&state=wrong');
        $stateFail->assertRedirect('http://localhost:5173/login?social_error=invalid_state&provider=google');
        $this->assertStringNotContainsString('state mismatch details', (string) $stateFail->headers->get('Location'));

        Socialite::fake('google', fn () => throw new \RuntimeException('secret-token-exchange-error-detail'));
        $exceptionFail = $this->get('/auth/google/callback?code=bad');
        $exceptionFail->assertRedirect('http://localhost:5173/login?social_error=oauth_failed&provider=google');
        $this->assertStringNotContainsString('secret-token-exchange-error-detail', (string) $exceptionFail->headers->get('Location'));

        $this->assertSame(0, User::count());
        $this->assertSame(0, SocialAccount::count());
        $this->assertDatabaseHas('audit_logs', ['event' => 'auth.social_login_failed']);
    }
}
