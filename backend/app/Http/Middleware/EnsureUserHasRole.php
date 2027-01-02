<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if ($user === null) {
            return response()->json([
                'message' => 'Unauthenticated.',
                'code' => 'unauthenticated',
            ], 401);
        }

        if (! $user->is_active) {
            return response()->json([
                'message' => 'This account has been deactivated.',
                'code' => 'account_deactivated',
            ], 401);
        }

        $roleValue = $user->role instanceof UserRole ? $user->role->value : (string) $user->role;

        if (! in_array($roleValue, $roles, true)) {
            return response()->json([
                'message' => 'You do not have permission to access this resource.',
                'code' => 'forbidden',
            ], 403);
        }

        return $next($request);
    }
}
