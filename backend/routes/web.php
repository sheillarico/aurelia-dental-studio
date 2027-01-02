<?php

use App\Http\Controllers\Api\SocialAuthController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// Browser OAuth round-trip routes: run in the web group so session-backed OAuth state is verified.
Route::prefix('auth')->group(function () {
    Route::get('/{provider}/redirect', [SocialAuthController::class, 'redirect'])
        ->whereIn('provider', ['google', 'facebook', 'apple'])
        ->middleware('throttle:social-oauth-redirect')
        ->name('social.redirect');

    Route::get('/{provider}/callback', [SocialAuthController::class, 'callback'])
        ->whereIn('provider', ['google', 'facebook', 'apple'])
        ->middleware('throttle:social-oauth-callback')
        ->name('social.callback');
});
