<?php

namespace Tests;

use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Cookie\CookieValuePrefix;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Testing\TestResponse;

abstract class TestCase extends BaseTestCase
{
    /** @var array<string, string> */
    private array $cookieJar = [];

    private bool $browserLifecycle = true;

    protected function setUp(): void
    {
        // Force sqlite :memory: into ALL env adapters BEFORE Laravel boots and BEFORE
        // RefreshDatabase (which runs inside parent::setUp()) can touch any database.
        $forced = [
            'APP_ENV' => 'testing',
            'DB_CONNECTION' => 'sqlite',
            'DB_DATABASE' => ':memory:',
            'DB_URL' => '',
            'CACHE_STORE' => 'array',
            'SESSION_DRIVER' => 'database',
            'QUEUE_CONNECTION' => 'sync',
            'MAIL_MAILER' => 'array',
        ];
        foreach ($forced as $key => $value) {
            putenv("{$key}={$value}");
            $_ENV[$key] = $value;
            $_SERVER[$key] = $value;
        }

        parent::setUp();

        $default = config('database.default');
        $database = config("database.connections.{$default}.database");
        if ($default !== 'sqlite' || $database !== ':memory:' || ! app()->runningUnitTests()) {
            throw new \RuntimeException(
                "Refusing to run tests on non-memory database [{$default}: {$database}] or outside testing env."
            );
        }

        $this->withCredentials();
    }

    public function call($method, $uri, $parameters = [], $cookies = [], $files = [], $server = [], $content = null)
    {
        // In a real PHP web server every request boots fresh auth guards. SessionGuard/RequestGuard
        // otherwise cache $user between simulated calls inside a single PHPUnit method.
        if ($this->browserLifecycle) {
            $this->app['auth']->forgetGuards();
            $this->app->make('session')->forgetDrivers();
            $this->app->forgetInstance('session.store');
        }

        return parent::call($method, $uri, $parameters, $cookies, $files, $server, $content);
    }

    public function actingAs(Authenticatable $user, $guard = null)
    {
        $this->browserLifecycle = false;
        $this->app['auth']->forgetGuards();

        return parent::actingAs($user, $guard);
    }

    /**
     * Headers matching a real browser on the SPA origin so Sanctum stateful middleware runs.
     */
    protected function stateful(): static
    {
        return $this->withHeaders([
            'Origin' => 'http://localhost:5173',
            'Referer' => 'http://localhost:5173/login',
            'Accept' => 'application/json',
        ]);
    }

    /**
     * Persist response cookies into a simple cookie jar for subsequent requests.
     */
    protected function rememberCookies(TestResponse $response): static
    {
        foreach ($response->headers->getCookies() as $cookie) {
            $this->cookieJar[$cookie->getName()] = (string) $cookie->getValue();
        }

        return $this->syncJarCookies();
    }

    protected function clearCookieJar(): static
    {
        $this->cookieJar = [];
        $this->defaultCookies = [];
        $this->unencryptedCookies = [];
        $this->browserLifecycle = true;

        return $this;
    }

    protected function sessionCookieFromJar(): ?string
    {
        $name = (string) config('session.cookie');
        $raw = $this->cookieJar[$name] ?? null;
        if ($raw === null) {
            return null;
        }

        return CookieValuePrefix::remove(Crypt::decryptString($raw));
    }

    protected function cookieValueFromJar(string $name): ?string
    {
        return $this->cookieJar[$name] ?? null;
    }

    private function syncJarCookies(): static
    {
        foreach ($this->cookieJar as $name => $value) {
            // Values from response Cookie objects are already raw (Symfony encodes only on serialization).
            $this->withUnencryptedCookie($name, $value);
        }

        return $this;
    }
}
