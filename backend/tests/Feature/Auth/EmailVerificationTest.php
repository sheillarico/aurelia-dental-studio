<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class EmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    private function signedVerificationUrl(User $user, ?\DateTimeInterface $expiresAt = null): string
    {
        $url = URL::temporarySignedRoute(
            'verification.verify',
            $expiresAt ?? now()->addMinutes(60),
            [
                'id' => $user->getKey(),
                'hash' => sha1($user->getEmailForVerification()),
            ],
        );

        $parts = parse_url($url);

        return ($parts['path'] ?? '/').'?'.($parts['query'] ?? '');
    }

    public function test_signed_verification_link_marks_email_verified_and_redirects_guest_to_login(): void
    {
        $user = User::factory()->patient()->unverified()->create();

        $url = (new VerifyEmail)->toMail($user)->actionUrl;
        $this->assertStringStartsWith('http://localhost:8000/api/auth/verify-email/', $url);

        $parts = parse_url($url);
        $response = $this->get($parts['path'].'?'.($parts['query'] ?? ''));

        $response->assertRedirect('http://localhost:5173/login?verified=1');
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'event' => 'auth.email_verified',
        ]);
    }

    public function test_signed_verification_link_redirects_logged_in_owner_of_email_to_dashboard(): void
    {
        $user = User::factory()->patient()->unverified()->create(['password' => 'Password123!']);

        $login = $this->stateful()->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'Password123!',
        ]);
        $this->rememberCookies($login);

        $response = $this->get($this->signedVerificationUrl($user), ['Accept' => 'text/html']);
        $response->assertRedirect('http://localhost:5173/my/appointments?verified=1');
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
    }

    public function test_tampered_expired_and_wrong_hash_links_are_rejected(): void
    {
        $user = User::factory()->patient()->unverified()->create();

        // 1. Tampered hash in path invalidates signature.
        $valid = $this->signedVerificationUrl($user);
        $tampered = str_replace(sha1($user->getEmailForVerification()), sha1('other@example.test'), $valid);
        $this->get($tampered)->assertRedirect('http://localhost:5173/login?verification_error=1');
        $this->assertFalse($user->fresh()->hasVerifiedEmail());

        // 2. Expired signature.
        $expired = $this->signedVerificationUrl($user, now()->subMinute());
        $this->get($expired)->assertRedirect('http://localhost:5173/login?verification_error=1');
        $this->assertFalse($user->fresh()->hasVerifiedEmail());

        // 3. Validly signed URL containing wrong email hash (controller hash check catches it).
        $wrongHashSigned = URL::temporarySignedRoute('verification.verify', now()->addMinutes(60), [
            'id' => $user->id,
            'hash' => sha1('different@example.test'),
        ]);
        $parts = parse_url($wrongHashSigned);
        $this->get($parts['path'].'?'.($parts['query'] ?? ''))
            ->assertRedirect('http://localhost:5173/login?verification_error=1');
        $this->assertFalse($user->fresh()->hasVerifiedEmail());

        // 4. Nonexistent user id with valid signature.
        $missingUserSigned = URL::temporarySignedRoute('verification.verify', now()->addMinutes(60), [
            'id' => 999999,
            'hash' => sha1('ghost@example.test'),
        ]);
        $parts = parse_url($missingUserSigned);
        $this->get($parts['path'].'?'.($parts['query'] ?? ''))
            ->assertRedirect('http://localhost:5173/login?verification_error=1');
    }

    public function test_resend_verification_requires_auth_and_only_sends_to_unverified_users(): void
    {
        Notification::fake();

        $this->stateful()->postJson('/api/auth/email/verification-notification')
            ->assertStatus(401)
            ->assertJsonPath('code', 'unauthenticated');

        $unverified = User::factory()->patient()->unverified()->create();
        $this->actingAs($unverified, 'sanctum')->withHeaders(['Accept' => 'application/json'])
            ->postJson('/api/auth/email/verification-notification')
            ->assertOk();

        Notification::assertSentTo($unverified, VerifyEmail::class);

        $verified = User::factory()->patient()->create();
        $this->actingAs($verified, 'sanctum')->withHeaders(['Accept' => 'application/json'])
            ->postJson('/api/auth/email/verification-notification')
            ->assertOk()
            ->assertJsonPath('message', 'Your email address is already verified.');

        Notification::assertSentToTimes($verified, VerifyEmail::class, 0);
    }
}
