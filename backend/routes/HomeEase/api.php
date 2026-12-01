<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\HomeEase\AuthController;
use App\Http\Controllers\Api\HomeEase\ServiceCatalogueController;
use App\Http\Controllers\Api\HomeEase\CustomerAddressController;
use App\Http\Controllers\Api\HomeEase\BookingController;

Route::prefix('homeease')->group(function () {

    Route::post('/send-otp', [AuthController::class, 'sendOtp'])
        ->middleware('throttle:3,1');

    Route::post('/verify-otp', [AuthController::class, 'verifyOtp'])
        ->middleware('throttle:5,1');

    // HomeEase service catalogue
    Route::get('/cities', [ServiceCatalogueController::class, 'cities']);

    Route::get('/categories', [ServiceCatalogueController::class, 'categories']);

    Route::get('/services', [ServiceCatalogueController::class, 'services']);

    Route::get('/services/{id}', [ServiceCatalogueController::class, 'showService']);

    // Customer address management
    Route::middleware('auth:sanctum')->group(function () {

        Route::prefix('addresses')->group(function () {
            Route::get('/', [CustomerAddressController::class, 'index']);
            Route::post('/', [CustomerAddressController::class, 'store']);
            Route::put('/{id}', [CustomerAddressController::class, 'update']);
            Route::patch('/{id}/default', [CustomerAddressController::class, 'setDefault']);
            Route::delete('/{id}', [CustomerAddressController::class, 'destroy']);
        });

        Route::post('/bookings', [BookingController::class, 'store']);
    });


    Route::get('/available-slots', [BookingController::class, 'availableSlots']);
   
});
