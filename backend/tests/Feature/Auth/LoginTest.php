<?php

namespace Tests\Feature\Auth;

use App\Exceptions\Auth\AuthFlowException;
use App\Models\Branch;
use App\Models\SocialAccount;
use App\Models\User;
use App\Services\AuthService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class LoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_each_role_can_log_in_and_receives_expected_redirect_and_profile_shape(): void
    {
        $branch = Branch::factory()->create(['name' => 'Makati Test Branch']);
        $staff = User::factory()->staff($branch)->create(['email' => 'staff@example.test', 'password' => 'Password123!']);
        $owner = User::factory()->owner()->create(['email' => 'owner@example.test', 'password' => 'Password123!']);
        $dentist = User::factory()->dentist()->create(['email' => 'dentist@example.test', 'password' => 'Password123!']);
        $dentist->branches()->attach($branch->id);
        $patient = User::factory()->patient()->unverified()->create(['email' => 'patient@example.test', 'password' => 'Password123!']);

        $cases = [
            ['owner@example.test', '/owner', $owner->id],
            ['staff@example.test', '/staff', $staff->id],
            ['dentist@example.test', '/dentist/schedule', $dentist->id],
            ['patient@example.test', '/my/appointments', $patient->id],
        ];

        foreach ($cases as [$email, $expectedRedirect, $expectedId]) {
            $this->clearCookieJar();
            $response = $this->stateful()->postJson('/api/auth/login', [
                'email' => $email,
                'password' => 'Password123!',
            ]);

            $response->assertOk()
                ->assertHeader('Cache-Control', 'no-store, private')
                ->assertJsonPath('redirect_to', $expectedRedirect)
                ->assertJsonPath('user.id', $expectedId)
                ->assertJsonStructure([
                    'user' => ['id', 'name', 'email', 'role', 'branch_id', 'branch', 'branches', 'email_verified_at'],
                    'redirect_to',
                ]);

            $this->rememberCookies($response);
            $me = $this->stateful()->getJson('/api/auth/me');
            $me->assertOk()->assertJsonPath('user.id', $expectedId)->assertJsonPath('redirect_to', $expectedRedirect);
        }

        // Branch information is hydrated for staff and dentists.
        $this->clearCookieJar();
        $staffLogin = $this->stateful()->postJson('/api/auth/login', [
            'email' => 'staff@example.test',
            'password' => 'Password123!',
        ]);
        $staffLogin->assertJsonPath('user.branch.name', 'Makati Test Branch')->assertJsonPath('user.branch_id', $branch->id);

        $this->assertDatabaseHas('audit_logs', ['event' => 'auth.login_succeeded']);
    }

    public function test_unknown_email_wrong_password_and_social_only_account_return_identical_non_enumerating_error(): void
    {
        $user = User::factory()->patient()->create(['email' => 'known@example.test', 'password' => 'Password123!']);
        $socialOnly = User::factory()->patient()->socialOnly()->create(['email' => 'social@example.test']);
        SocialAccount::create([
            'user_id' => $socialOnly->id,
            'provider' => 'google',
            'provider_user_id' => 'google-uid-1',
            'provider_email' => 'social@example.test',
        ]);

        $responses = [
            $this->stateful()->postJson('/api/auth/login', ['email' => 'nobody@example.test', 'password' => 'Password123!']),
            $this->stateful()->postJson('/api/auth/login', ['email' => 'known@example.test', 'password' => 'WrongPassword1']),
            $this->stateful()->postJson('/api/auth/login', ['email' => 'social@example.test', 'password' => 'Password123!']),
        ];

        $bodies = [];
        foreach ($responses as $response) {
            $response->assertStatus(422)->assertJsonPath('code', 'invalid_credentials');
            $body = $response->json();
            $this->assertSame('These credentials do not match our records.', $body['message']);
            $bodies[] = [$body['code'], $body['message']];
        }

        $this->assertCount(1, array_unique($bodies, SORT_REGULAR));
        $this->assertGuest('web');
        $this->assertSame(2, User::count());
    }

    public function test_deactivated_account_returns_403_only_when_password_is_correct(): void
    {
        $inactive = User::factory()->patient()->inactive()->create([
            'email' => 'inactive@example.test',
            'password' => 'Password123!',
        ]);

        $this->stateful()->postJson('/api/auth/login', [
            'email' => $inactive->email,
            'password' => 'WrongPassword1',
        ])->assertStatus(422)->assertJsonPath('code', 'invalid_credentials');

        $this->stateful()->postJson('/api/auth/login', [
            'email' => $inactive->email,
            'password' => 'Password123!',
        ])->assertStatus(403)->assertJsonPath('code', 'account_deactivated');

        $this->assertGuest('web');
    }

    public function test_login_regenerates_session_id_and_invalidates_old_session(): void
    {
        User::factory()->owner()->create(['email' => 'owner@example.test', 'password' => 'Password123!']);

        $csrf = $this->stateful()->get('/sanctum/csrf-cookie');
        $csrf->assertNoContent();
        $this->rememberCookies($csrf);
        $beforeId = $this->sessionCookieFromJar();
        $this->assertNotNull($beforeId);

        $login = $this->stateful()->postJson('/api/auth/login', [
            'email' => 'owner@example.test',
            'password' => 'Password123!',
        ]);
        $login->assertOk();
        $this->rememberCookies($login);

        $afterId = $this->sessionCookieFromJar();
        $this->assertNotNull($afterId);
        $this->assertNotSame($beforeId, $afterId);
    }

    public function test_remember_me_sets_recaller_cookie(): void
    {
        User::factory()->patient()->create(['email' => 'remember@example.test', 'password' => 'Password123!']);

        $response = $this->stateful()->postJson('/api/auth/login', [
            'email' => 'remember@example.test',
            'password' => 'Password123!',
            'remember' => true,
        ]);

        $response->assertOk();
        $cookieNames = array_map(fn ($c) => $c->getName(), $response->headers->getCookies());
        $this->assertTrue(
            count(array_filter($cookieNames, fn (string $n) => str_starts_with($n, 'remember_web_'))) === 1,
            'Expected a remember_web_ cookie, got: '.implode(', ', $cookieNames),
        );
    }

    public function test_login_is_rate_limited_after_five_failures_and_resets_after_success(): void
    {
        User::factory()->patient()->create(['email' => 'limit@example.test', 'password' => 'Password123!']);

        // Part 1: 5 failures then 429 with Retry-After.
        for ($i = 1; $i <= 5; $i++) {
            $this->stateful()->postJson('/api/auth/login', [
                'email' => 'limit@example.test',
                'password' => 'WrongPassword1',
            ])->assertStatus(422)->assertJsonPath('code', 'invalid_credentials');
        }

        $blocked = $this->stateful()->postJson('/api/auth/login', [
            'email' => 'limit@example.test',
            'password' => 'Password123!',
        ]);
        $blocked->assertStatus(429)->assertJsonPath('code', 'too_many_attempts');
        $this->assertNotNull($blocked->headers->get('Retry-After'));
        $this->assertGreaterThan(0, (int) $blocked->headers->get('Retry-After'));

        // Part 2: in a fresh service context, success clears failed-attempt counter.
        $request = Request::create('/api/auth/login', 'POST', [], [], [], ['REMOTE_ADDR' => '10.0.0.99']);
        $service = app(AuthService::class);
        for ($i = 1; $i <= 4; $i++) {
            try {
                $service->attemptLogin($request, 'limit@example.test', 'WrongPassword1', false);
                $this->fail('Expected AuthFlowException on attempt '.$i);
            } catch (AuthFlowException $e) {
                $this->assertSame(422, $e->status);
            }
        }

        $user = $service->attemptLogin($request, 'limit@example.test', 'Password123!', false);
        $this->assertSame('limit@example.test', $user->email);

        // Counter was cleared by success: 5 failures yield 422 again, and the 6th attempt yields 429.
        for ($i = 1; $i <= 6; $i++) {
            try {
                $service->attemptLogin($request, 'limit@example.test', 'WrongPassword1', false);
                $this->fail('Expected AuthFlowException after counter reset on attempt '.$i);
            } catch (AuthFlowException $e) {
                $this->assertSame($i === 6 ? 429 : 422, $e->status);
            }
        }
    }

    public function test_ip_wide_rate_limit_blocks_credential_stuffing_across_emails(): void
    {
        $service = app(AuthService::class);
        $request = Request::create('/api/auth/login', 'POST', [], [], [], ['REMOTE_ADDR' => '203.0.113.10']);

        for ($i = 1; $i <= 30; $i++) {
            try {
                $service->attemptLogin($request, "unknown{$i}@example.test", 'WrongPassword1', false);
                $this->fail('Expected invalid credentials');
            } catch (AuthFlowException $e) {
                $this->assertSame(422, $e->status);
            }
        }

        try {
            $service->attemptLogin($request, 'another31@example.test', 'WrongPassword1', false);
            $this->fail('Expected IP-wide throttle to trigger');
        } catch (AuthFlowException $e) {
            $this->assertSame('too_many_attempts', $e->errorCode);
            $this->assertSame(429, $e->status);
        }
    }

    public function test_logout_is_post_only_invalidates_session_and_clears_authentication(): void
    {
        $user = User::factory()->patient()->create(['email' => 'bye@example.test', 'password' => 'Password123!']);

        $login = $this->stateful()->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'Password123!',
        ]);
        $login->assertOk();
        $this->rememberCookies($login);
        $this->assertSame(1, DB::table('sessions')->where('id', (string) $this->sessionCookieFromJar())->count());

        $this->stateful()->getJson('/api/auth/me')->assertOk();
        $oldSessionCookie = $this->cookieValueFromJar((string) config('session.cookie'));
        $oldSessionId = $this->sessionCookieFromJar();
        $this->assertNotNull($oldSessionCookie);
        $this->assertNotNull($oldSessionId);

        $logout = $this->stateful()->postJson('/api/auth/logout');
        $logout->assertOk();
        $this->assertSame(0, DB::table('sessions')->where('id', $oldSessionId)->count());
        $this->rememberCookies($logout);

        // Current session cookie no longer authenticates.
        $this->stateful()->getJson('/api/auth/me')
            ->assertStatus(401)
            ->assertJsonPath('code', 'unauthenticated');

        // Replaying the pre-logout session cookie also fails (session invalidated server-side).
        $this->clearCookieJar();
        $this->withUnencryptedCookie((string) config('session.cookie'), $oldSessionCookie)
            ->stateful()->getJson('/api/auth/me')
            ->assertStatus(401)
            ->assertJsonPath('code', 'unauthenticated');

        $this->stateful()->get('/api/auth/logout')->assertStatus(405);
    }

    public function test_me_requires_authentication_and_active_account(): void
    {
        $this->stateful()->getJson('/api/auth/me')->assertStatus(401)->assertJsonPath('code', 'unauthenticated');

        $user = User::factory()->patient()->create(['password' => 'Password123!']);
        $login = $this->stateful()->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'Password123!',
        ]);
        $this->rememberCookies($login);

        // Deactivate account behind the active session.
        app(AuthService::class)->deactivate($user);

        // If the session row was removed (database driver), auth:sanctum rejects it with 401;
        // if session data is still presented, active middleware rejects deactivated user with 401.
        $response = $this->stateful()->getJson('/api/auth/me');
        $response->assertStatus(401);
        $this->assertSame(0, DB::table('sessions')->where('user_id', $user->id)->count());
    }

    public function test_active_middleware_revokes_live_session_and_logs_out_deactivated_user(): void
    {
        $user = User::factory()->patient()->create(['email' => 'live@example.test', 'password' => 'Password123!']);
        $login = $this->stateful()->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'Password123!',
        ]);
        $login->assertOk();
        $this->rememberCookies($login);

        $this->stateful()->getJson('/api/auth/me')->assertOk();

        // Flip flag directly (bypassing AuthService::deactivate) so cookie/session store still holds the session.
        DB::table('users')->where('id', $user->id)->update(['is_active' => false]);

        $response = $this->stateful()->getJson('/api/auth/me');
        $response->assertStatus(401)->assertJsonPath('code', 'account_deactivated');
    }

    public function test_no_public_manual_registration_endpoint_exists(): void
    {
        $this->stateful()->postJson('/api/auth/register', [
            'name' => 'Manual Signup',
            'email' => 'manual@example.test',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ])->assertStatus(404);

        $this->assertDatabaseMissing('users', ['email' => 'manual@example.test']);
    }

    public function test_login_validation_errors_have_structured_shape(): void
    {
        $response = $this->stateful()->postJson('/api/auth/login', [
            'email' => 'not-an-email',
            'password' => '',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('code', 'validation_failed')
            ->assertJsonValidationErrors(['email', 'password']);
    }
}
