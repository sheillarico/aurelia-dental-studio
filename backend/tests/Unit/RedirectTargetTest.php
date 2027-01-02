<?php

namespace Tests\Unit;

use App\Enums\UserRole;
use App\Support\RedirectTarget;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class RedirectTargetTest extends TestCase
{
    public static function unsafeTargets(): array
    {
        return [
            ['https://evil.example.com/steal'],
            ['http://localhost:5173/owner'],
            ['//evil.example.com'],
            ['/\\evil.example.com'],
            ['javascript:alert(1)'],
            ['/owner%2f..%2flogin'],
            ['/%5cevil'],
            ["/owner\r\nSet-Cookie:x"],
            ['/owner path'],
            [str_repeat('/a', 1100)],
            [null],
            [''],
            ['my/appointments'],
        ];
    }

    #[DataProvider('unsafeTargets')]
    public function test_rejects_unsafe_redirect_targets(?string $raw): void
    {
        $this->assertNull(RedirectTarget::sanitize($raw));
        $this->assertSame('/my/appointments', RedirectTarget::forRole($raw, UserRole::Patient));
    }

    public function test_allows_safe_paths_and_keeps_only_non_sensitive_query_keys(): void
    {
        $this->assertSame('/privacy-policy?step=1', RedirectTarget::sanitize('/privacy-policy?reason=pain&step=1'));
        $this->assertSame('/', RedirectTarget::sanitize('/'));
        $this->assertSame('/my/appointments?branch=2', RedirectTarget::sanitize('/my/appointments?branch=2&reason=secret'));
        $this->assertSame('/my/appointments', RedirectTarget::sanitize('/my/appointments?reason=toothache'));
        $this->assertSame('/my/appointments', RedirectTarget::forRole('/my/appointments?reason=toothache', UserRole::Patient));
        $this->assertSame('/privacy-policy?step=1', RedirectTarget::forRole('/privacy-policy?reason=pain&step=1', UserRole::Owner));
    }

    public function test_enforces_role_scope_for_protected_paths(): void
    {
        $this->assertSame('/owner', RedirectTarget::forRole('/owner', UserRole::Owner));
        $this->assertSame('/staff', RedirectTarget::forRole('/owner', UserRole::Staff));
        $this->assertSame('/staff', RedirectTarget::forRole('/my/appointments', UserRole::Staff));
        $this->assertSame('/dentist/schedule', RedirectTarget::forRole('/dentist/schedule', UserRole::Dentist));
        $this->assertSame('/my/appointments', RedirectTarget::forRole('/dentist/schedule', UserRole::Patient));
        $this->assertSame('/my/appointments', RedirectTarget::forRole('/mystuff', UserRole::Patient));
    }

    public function test_normalizes_dot_segments_and_rejects_traversal_above_root(): void
    {
        $this->assertSame('/foo/owner', RedirectTarget::sanitize('/foo/./bar/../owner'));
        $this->assertNull(RedirectTarget::sanitize('/../secret'));
        $this->assertSame('/my/appointments', RedirectTarget::forRole('/../secret', UserRole::Patient));
    }
}
