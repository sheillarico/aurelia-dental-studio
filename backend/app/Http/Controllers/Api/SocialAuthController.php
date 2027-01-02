<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\OnboardingRequest;
use App\Http\Resources\UserResource;
use App\Services\SocialAuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirectResponse;

class SocialAuthController extends Controller
{
    public function __construct(private SocialAuthService $social) {}

    public function providers(): JsonResponse
    {
        return response()
            ->json(['providers' => $this->social->availability()])
            ->header('Cache-Control', 'no-store, private');
    }

    public function redirect(string $provider, Request $request): SymfonyRedirectResponse
    {
        $redirectTarget = $request->query('redirect');

        return $this->social->redirectToProvider(
            $provider,
            is_string($redirectTarget) ? $redirectTarget : null,
            $request,
        );
    }

    public function callback(string $provider, Request $request): SymfonyRedirectResponse
    {
        return $this->social->handleCallback($provider, $request);
    }

    public function onboarding(Request $request): JsonResponse
    {
        $currentUser = $request->user();
        if ($currentUser !== null) {
            return response()->json([
                'message' => 'You are already signed in.',
                'code' => 'already_authenticated',
                'redirect_to' => $currentUser->role->homePath(),
            ], 409);
        }

        return response()
            ->json(['onboarding' => $this->social->pendingOnboarding($request)])
            ->header('Cache-Control', 'no-store, private');
    }

    public function completeOnboarding(OnboardingRequest $request): JsonResponse
    {
        $result = $this->social->completeOnboarding($request, [
            'name' => (string) $request->validated('name'),
            'email' => (string) $request->validated('email'),
        ]);

        return response()
            ->json([
                'user' => (new UserResource($result['user']))->toArray($request),
                'redirect_to' => $result['redirect_to'],
            ], 201)
            ->header('Cache-Control', 'no-store, private');
    }

    public function cancelOnboarding(Request $request): JsonResponse
    {
        $this->social->cancelOnboarding($request);

        return response()->json(['message' => 'Onboarding cancelled.']);
    }
}
