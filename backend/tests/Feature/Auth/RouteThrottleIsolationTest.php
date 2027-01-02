<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class RouteThrottleIsolationTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_route_limits_have_independent_counters(): void
    {
        Notification::fake();

        // Exceed forgot-password's 5/min limit using other guest routes first.
        for ($i = 0; $i < 4; $i++) {
            $this->stateful()->getJson('/api/auth/providers')->assertOk();
            $this->stateful()->getJson('/api/auth/me')->assertStatus(401);
        }

        // Forgot-password keeps its own full 5-attempt budget and throttles on the 6th.
        for ($i = 0; $i < 5; $i++) {
            $this->stateful()->postJson('/api/auth/forgot-password', [
                'email' => "guest{$i}@example.test",
            ])->assertOk();
        }

        $blockedForgot = $this->stateful()->postJson('/api/auth/forgot-password', [
            'email' => 'guest9@example.test',
        ]);
        $blockedForgot->assertStatus(429)
            ->assertJsonPath('code', 'too_many_attempts');
        $this->assertNotNull($blockedForgot->headers->get('Retry-After'));

        // Login route throttle (10/min route budget, 30/min service IP budget) is not exhausted by forgot-password.
        for ($i = 0; $i < 6; $i++) {
            $this->stateful()->postJson('/api/auth/login', [
                'email' => "nobody{$i}@example.test",
                'password' => 'WrongPassword123',
            ])->assertStatus(422)->assertJsonPath('code', 'invalid_credentials');
        }
    }

    public function test_authenticated_logout_limit_is_not_shared_with_me_route(): void
    {
        $user = User::factory()->patient()->create([
            'email' => 'patient-throttle@example.test',
            'password' => 'Password123!',
        ]);

        $login = $this->stateful()->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'Password123!',
        ]);
        $login->assertOk();
        $this->rememberCookies($login);

        // Exceed logout's 30/min budget on /me while staying inside /me's own 60/min budget.
        for ($i = 0; $i < 35; $i++) {
            $this->stateful()->getJson('/api/auth/me')->assertOk();
        }

        $logout = $this->stateful()->postJson('/api/auth/logout');
        $logout->assertOk();
        $this->rememberCookies($logout);

        $this->stateful()->getJson('/api/auth/me')
            ->assertStatus(401)
            ->assertJsonPath('code', 'unauthenticated');
    }
}
