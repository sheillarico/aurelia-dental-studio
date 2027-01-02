<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\SocialAuthController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:auth-login');
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:auth-forgot-password');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:auth-reset-password');

    Route::get('/providers', [SocialAuthController::class, 'providers'])->middleware('throttle:auth-providers');
    Route::get('/verify-email/{id}/{hash}', [AuthController::class, 'verifyEmail'])
        ->middleware(['signed', 'throttle:auth-verify-email'])
        ->name('verification.verify');

    Route::middleware('throttle:auth-onboarding')->group(function () {
        Route::get('/onboarding', [SocialAuthController::class, 'onboarding']);
        Route::post('/onboarding', [SocialAuthController::class, 'completeOnboarding']);
        Route::post('/onboarding/cancel', [SocialAuthController::class, 'cancelOnboarding']);
    });

    Route::middleware(['auth:sanctum', 'active'])->group(function () {
        Route::get('/me', [AuthController::class, 'me'])->middleware('throttle:auth-me');
        Route::post('/logout', [AuthController::class, 'logout'])->middleware('throttle:auth-logout');
        Route::post('/email/verification-notification', [AuthController::class, 'sendVerificationEmail'])
            ->middleware('throttle:auth-email-verification')
            ->name('verification.send');
    });
});
