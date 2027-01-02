<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Http\Request;

class AuditLogger
{
    /**
     * Record a security/auth event. Context must contain only safe categorical values
     * — never passwords, tokens, cookies, or health/visit details.
     *
     * @param  array<string, string|int|bool|null>  $context
     */
    public function record(string $event, ?int $userId, ?Request $request, array $context = []): void
    {
        AuditLog::create([
            'user_id' => $userId,
            'event' => $event,
            'ip_address' => $request?->ip(),
            'user_agent' => $request ? mb_substr((string) $request->userAgent(), 0, 512) : null,
            'context' => $context !== [] ? $context : null,
            'created_at' => now(),
        ]);
    }
}
