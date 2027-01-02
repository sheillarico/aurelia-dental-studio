<?php

namespace App\Support;

use App\Enums\UserRole;

/**
 * Validates post-login redirect targets to prevent open redirects and keep
 * non-sensitive paths within the user's role scope. Never carries health data.
 */
class RedirectTarget
{
    /** @var list<string> */
    private const PUBLIC_EXACT = ['/', '/privacy-policy', '/terms-of-service'];

    /** @var list<string> */
    private const SAFE_QUERY_KEYS = ['branch', 'service', 'dentist', 'date', 'time', 'step'];

    public static function sanitize(?string $raw): ?string
    {
        if ($raw === null || $raw === '' || strlen($raw) > 2048) {
            return null;
        }

        if (! str_starts_with($raw, '/') || str_starts_with($raw, '//')) {
            return null;
        }

        if (preg_match('/[\x00-\x20\x7F\\\\]/', $raw) === 1) {
            return null;
        }

        $lower = strtolower($raw);
        foreach (['%2f', '%5c', '%00', '%2e'] as $encoded) {
            if (str_contains($lower, $encoded)) {
                return null;
            }
        }

        $parts = parse_url($raw);
        if ($parts === false || isset($parts['scheme'], $parts['host']) || isset($parts['host']) || isset($parts['user']) || isset($parts['pass'])) {
            return null;
        }

        $rawPath = $parts['path'] ?? '/';
        $normalizedPath = self::normalizePath($rawPath);
        if ($normalizedPath === null) {
            return null;
        }

        $safeQuery = '';
        if (! empty($parts['query'])) {
            $params = [];
            foreach (explode('&', $parts['query']) as $pair) {
                if ($pair === '') {
                    continue;
                }
                [$key, $value] = array_pad(explode('=', $pair, 2), 2, '');
                $key = urldecode($key);
                $value = urldecode($value);
                if (in_array($key, self::SAFE_QUERY_KEYS, true) && strlen($value) <= 100) {
                    $params[$key] = $value;
                }
            }
            if ($params !== []) {
                $safeQuery = '?'.http_build_query($params);
            }
        }

        return $normalizedPath.$safeQuery;
    }

    public static function forRole(?string $raw, UserRole $role): string
    {
        $safe = self::sanitize($raw);

        if ($safe !== null) {
            $path = explode('?', $safe, 2)[0];
            if (in_array($path, self::PUBLIC_EXACT, true)) {
                return $safe;
            }

            $prefix = $role->prefix();
            if ($path === $prefix || str_starts_with($path, $prefix.'/')) {
                return $safe;
            }
        }

        return $role->homePath();
    }

    private static function normalizePath(string $path): ?string
    {
        $segments = [];
        foreach (explode('/', $path) as $segment) {
            if ($segment === '' || $segment === '.') {
                continue;
            }
            if ($segment === '..') {
                if ($segments === []) {
                    return null;
                }
                array_pop($segments);

                continue;
            }
            $segments[] = $segment;
        }

        return '/'.implode('/', $segments);
    }
}
