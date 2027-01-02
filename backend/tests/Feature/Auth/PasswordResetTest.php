<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_forgot_password_returns_identical_generic_message_and_only_notifies_existing_accounts(): void
    {
        Notification::fake();

        $user = User::factory()->patient()->create(['email' => 'exists@example.test']);

        $known = $this->stateful()->postJson('/api/auth/forgot-password', ['email' => 'exists@example.test']);
        $unknown = $this->stateful()->postJson('/api/auth/forgot-password', ['email' => 'missing@example.test']);
        $socialOnly = User::factory()->socialOnly()->create(['email' => 'social@example.test']);

        $socialOnlyResponse = $this->stateful()->postJson('/api/auth/forgot-password', ['email' => 'social@example.test']);

        $known->assertOk();
        $unknown->assertOk();
        $socialOnlyResponse->assertOk();

        $this->assertSame($known->json(), $unknown->json());
        $this->assertSame($known->json(), $socialOnlyResponse->json());
        $this->assertSame(
            'If an account exists for that email, a password reset link has been sent.',
            $known->json('message'),
        );

        Notification::assertSentTo($user, ResetPassword::class);
        Notification::assertSentTo($socialOnly, ResetPassword::class);
        Notification::assertSentTimes(ResetPassword::class, 2);
        $this->assertDatabaseHas('audit_logs', ['event' => 'auth.password_reset_requested']);
    }

    public function test_forgot_password_validates_email(): void
    {
        Notification::fake();

        $this->stateful()->postJson('/api/auth/forgot-password', ['email' => 'bad-email'])
            ->assertStatus(422)
            ->assertJsonPath('code', 'validation_failed')
            ->assertJsonValidationErrors(['email']);
    }

    public function test_forgot_password_is_rate_limited(): void
    {
        Notification::fake();

        for ($i = 0; $i < 5; $i++) {
            $this->stateful()->postJson('/api/auth/forgot-password', ['email' => "user{$i}@example.test"])->assertOk();
        }

        $this->stateful()->postJson('/api/auth/forgot-password', ['email' => 'user9@example.test'])
            ->assertStatus(429)
            ->assertJsonPath('code', 'too_many_attempts');
    }

    public function test_reset_password_notification_builds_frontend_url(): void
    {
        $user = User::factory()->patient()->create(['email' => 'front@example.test']);
        $mail = (new ResetPassword('plain-test-token'))->toMail($user);

        $this->assertStringStartsWith('http://localhost:5173/reset-password?', $mail->actionUrl);
        $query = [];
        parse_str((string) parse_url($mail->actionUrl, PHP_URL_QUERY), $query);
        $this->assertSame('plain-test-token', $query['token']);
        $this->assertSame('front@example.test', $query['email']);
    }

    public function test_valid_reset_sets_hashed_password_once_revokes_sessions_and_token_is_single_use(): void
    {
        $user = User::factory()->patient()->create([
            'email' => 'reset@example.test',
            'password' => 'OldPassword123',
        ]);
        DB::table('sessions')->insert([
            'id' => 'session-for-reset-user-1234567890',
            'user_id' => $user->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
            'payload' => 'a:0:{}',
            'last_activity' => time(),
        ]);

        $token = Password::createToken($user);

        $response = $this->stateful()->postJson('/api/auth/reset-password', [
            'token' => $token,
            'email' => 'reset@example.test',
            'password' => 'BrandNewPass99',
            'password_confirmation' => 'BrandNewPass99',
        ]);

        $response->assertOk();
        $fresh = $user->fresh();
        $this->assertNotNull($fresh->password);
        $this->assertStringStartsWith('$2y$', $fresh->password);
        $this->assertTrue(Hash::check('BrandNewPass99', $fresh->password));
        $this->assertSame(0, DB::table('sessions')->where('user_id', $user->id)->count());
        $this->assertDatabaseHas('audit_logs', ['event' => 'auth.password_reset_succeeded']);

        // Token cannot be reused.
        $this->stateful()->postJson('/api/auth/reset-password', [
            'token' => $token,
            'email' => 'reset@example.test',
            'password' => 'AnotherPass999',
            'password_confirmation' => 'AnotherPass999',
        ])->assertStatus(422)->assertJsonPath('code', 'invalid_reset_token');

        // Old password no longer works; new password works.
        $this->stateful()->postJson('/api/auth/login', [
            'email' => 'reset@example.test',
            'password' => 'OldPassword123',
        ])->assertStatus(422)->assertJsonPath('code', 'invalid_credentials');

        $this->stateful()->postJson('/api/auth/login', [
            'email' => 'reset@example.test',
            'password' => 'BrandNewPass99',
        ])->assertOk();
    }

    public function test_social_only_user_can_set_first_password_via_reset_flow(): void
    {
        $user = User::factory()->patient()->socialOnly()->create(['email' => 'socialset@example.test']);
        $this->assertNull($user->password);

        $token = Password::createToken($user);

        $this->stateful()->postJson('/api/auth/reset-password', [
            'token' => $token,
            'email' => 'socialset@example.test',
            'password' => 'FirstPassword77',
            'password_confirmation' => 'FirstPassword77',
        ])->assertOk();

        $this->assertNotNull($user->fresh()->password);
        $this->stateful()->postJson('/api/auth/login', [
            'email' => 'socialset@example.test',
            'password' => 'FirstPassword77',
        ])->assertOk()->assertJsonPath('redirect_to', '/my/appointments');
    }

    public function test_invalid_token_wrong_email_weak_password_and_expired_token_are_rejected(): void
    {
        $user = User::factory()->patient()->create([
            'email' => 'strict@example.test',
            'password' => 'OldPassword123',
        ]);
        $token = Password::createToken($user);

        // Invalid token string
        $this->stateful()->postJson('/api/auth/reset-password', [
            'token' => 'totally-wrong-token',
            'email' => 'strict@example.test',
            'password' => 'GoodPassword123',
            'password_confirmation' => 'GoodPassword123',
        ])->assertStatus(422)->assertJsonPath('code', 'invalid_reset_token');

        // Valid token but wrong email
        $other = User::factory()->patient()->create(['email' => 'other@example.test']);
        $this->stateful()->postJson('/api/auth/reset-password', [
            'token' => $token,
            'email' => $other->email,
            'password' => 'GoodPassword123',
            'password_confirmation' => 'GoodPassword123',
        ])->assertStatus(422)->assertJsonPath('code', 'invalid_reset_token');

        // Weak password (no numbers, too short) fails Password::defaults()
        $this->stateful()->postJson('/api/auth/reset-password', [
            'token' => $token,
            'email' => 'strict@example.test',
            'password' => 'short',
            'password_confirmation' => 'short',
        ])->assertStatus(422)->assertJsonPath('code', 'validation_failed')->assertJsonValidationErrors('password');

        // Confirmation mismatch
        $this->stateful()->postJson('/api/auth/reset-password', [
            'token' => $token,
            'email' => 'strict@example.test',
            'password' => 'GoodPassword123',
            'password_confirmation' => 'Mismatch12345',
        ])->assertStatus(422)->assertJsonValidationErrors('password');

        // Expired broker token
        $expireMinutes = (int) config('auth.passwords.users.expire', 60);
        $this->travel($expireMinutes + 1)->minutes();

        $this->stateful()->postJson('/api/auth/reset-password', [
            'token' => $token,
            'email' => 'strict@example.test',
            'password' => 'GoodPassword123',
            'password_confirmation' => 'GoodPassword123',
        ])->assertStatus(422)->assertJsonPath('code', 'invalid_reset_token');

        $this->assertTrue(Hash::check('OldPassword123', $user->fresh()->password));
    }
}
