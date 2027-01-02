<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuthController extends Controller
{
    public function __construct(
        private AuthService $auth,
        private AuditLogger $audit,
    ) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $user = $this->auth->attemptLogin(
            $request,
            (string) $request->validated('email'),
            (string) $request->validated('password'),
            $request->boolean('remember'),
        );

        return response()
            ->json($this->authPayload($user, $request))
            ->header('Cache-Control', 'no-store, private');
    }

    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->loadMissing(['branch', 'branches']);

        return response()
            ->json($this->authPayload($user, $request))
            ->header('Cache-Control', 'no-store, private');
    }

    public function logout(Request $request): JsonResponse
    {
        $this->auth->logout($request);

        return response()
            ->json(['message' => 'Logged out.'])
            ->header('Cache-Control', 'no-store, private');
    }

    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        $this->auth->sendPasswordResetLink((string) $request->validated('email'), $request);

        return response()
            ->json([
                'message' => 'If an account exists for that email, a password reset link has been sent.',
            ])
            ->header('Cache-Control', 'no-store, private');
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $this->auth->resetPassword(
            (string) $request->validated('email'),
            (string) $request->validated('token'),
            (string) $request->validated('password'),
            $request,
        );

        return response()
            ->json([
                'message' => 'Your password has been reset. Please sign in with your new password.',
            ])
            ->header('Cache-Control', 'no-store, private');
    }

    public function sendVerificationEmail(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Your email address is already verified.']);
        }

        $user->sendEmailVerificationNotification();

        return response()->json(['message' => 'A new verification link has been sent to your email address.']);
    }

    public function verifyEmail(Request $request, string $id, string $hash)
    {
        $user = User::find($id);
        $frontendBase = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');

        if (! $user instanceof User || ! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'This verification link is invalid.',
                    'code' => 'invalid_verification_link',
                ], 403);
            }

            return redirect()->away($frontendBase.'/login?verification_error=1');
        }

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            $this->audit->record('auth.email_verified', $user->id, $request);
        }

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Your email address has been verified.']);
        }

        $target = $request->user()?->id === $user->id
            ? '/my/appointments?verified=1'
            : '/login?verified=1';

        return redirect()->away($frontendBase.$target);
    }

    /**
     * @return array<string, mixed>
     */
    private function authPayload(User $user, Request $request): array
    {
        return [
            'user' => (new UserResource($user))->toArray($request),
            'redirect_to' => $user->role->homePath(),
        ];
    }
}
