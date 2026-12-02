<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\HomeEase\AuthController;
use App\Http\Controllers\Api\HomeEase\ServiceCatalogueController;
use App\Http\Controllers\Api\HomeEase\CustomerAddressController;
use App\Http\Controllers\Api\HomeEase\BookingController;
use App\Http\Middleware\UseHomeEaseSanctum;

Route::prefix('homeease')->middleware(UseHomeEaseSanctum::class)->group(function () {

    Route::post('/send-otp', [AuthController::class, 'sendOtp'])
        ->middleware('throttle:3,1');

    Route::post('/verify-otp', [AuthController::class, 'verifyOtp'])
        ->middleware('throttle:5,1');

    // HomeEase service catalogue
    Route::get('/cities', [ServiceCatalogueController::class, 'cities']);

    Route::get('/categories', [ServiceCatalogueController::class, 'categories']);

    Route::get('/services', [ServiceCatalogueController::class, 'services']);

    Route::get('/services/{id}', [ServiceCatalogueController::class, 'showService']);

    // Customer address & booking management
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::put('/me', [AuthController::class, 'updateProfile']);

        Route::prefix('addresses')->group(function () {
            Route::get('/', [CustomerAddressController::class, 'index']);
            Route::post('/', [CustomerAddressController::class, 'store']);
            Route::put('/{id}', [CustomerAddressController::class, 'update']);
            Route::patch('/{id}/default', [CustomerAddressController::class, 'setDefault']);
            Route::delete('/{id}', [CustomerAddressController::class, 'destroy']);
        });

        Route::get('/bookings', [BookingController::class, 'index']);
        Route::post('/bookings', [BookingController::class, 'store']);
        Route::get('/bookings/{id}', [BookingController::class, 'show']);
        Route::post('/bookings/{id}/cancel', [BookingController::class, 'cancel']);
        Route::post('/bookings/{id}/review', [BookingController::class, 'review']);
    });


    Route::get('/available-slots', [BookingController::class, 'availableSlots']);
   
});
