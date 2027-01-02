<?php

namespace App\Exceptions\Auth;

use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuthFlowException extends Exception
{
    /**
     * @param  array<string, list<string>>  $fieldErrors
     */
    public function __construct(
        public readonly string $errorCode,
        public readonly int $status,
        string $message,
        public readonly array $fieldErrors = [],
        public readonly ?int $retryAfter = null,
    ) {
        parent::__construct($message, $status);
    }

    public static function invalidCredentials(): self
    {
        return new self(
            errorCode: 'invalid_credentials',
            status: 422,
            message: 'These credentials do not match our records.',
            fieldErrors: [],
        );
    }

    public static function accountDeactivated(): self
    {
        return new self(
            errorCode: 'account_deactivated',
            status: 403,
            message: 'This account has been deactivated. Please contact the clinic for assistance.',
        );
    }

    public static function tooManyAttempts(int $retryAfter): self
    {
        return new self(
            errorCode: 'too_many_attempts',
            status: 429,
            message: 'Too many attempts. Please wait a moment and try again.',
            retryAfter: max(1, $retryAfter),
        );
    }

    public static function invalidResetToken(): self
    {
        return new self(
            errorCode: 'invalid_reset_token',
            status: 422,
            message: 'This password reset link is invalid or has expired. Please request a new reset link.',
            fieldErrors: ['token' => ['This password reset link is invalid or has expired.']],
        );
    }

    public static function onboardingExpired(): self
    {
        return new self(
            errorCode: 'onboarding_session_expired',
            status: 401,
            message: 'Your sign-up session has expired. Please start again with your social account.',
        );
    }

    public function render(Request $request): JsonResponse
    {
        $payload = [
            'message' => $this->getMessage(),
            'code' => $this->errorCode,
        ];

        if ($this->fieldErrors !== []) {
            $payload['errors'] = $this->fieldErrors;
        }

        return response()
            ->json($payload, $this->status)
            ->withHeaders(array_filter([
                'Retry-After' => $this->retryAfter !== null ? (string) $this->retryAfter : null,
                'Cache-Control' => 'no-store, private',
            ]));
    }
}
