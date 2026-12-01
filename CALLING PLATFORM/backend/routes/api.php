<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\OrganizationController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AiAgentController;
use App\Http\Controllers\Api\PackageController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\WalletController;
use App\Http\Controllers\Api\CallTransactionController;
use App\Http\Controllers\Api\CampaignController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\RolePermissionController;
use App\Http\Controllers\Api\UserManagementController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');


Route::post('/login', [AuthController::class, 'login']);
Route::middleware(['auth:sanctum', 'role:Super Admin'])->prefix('admin')->group(function () {
    Route::get('/users', [UserManagementController::class, 'index']);
    Route::put('/users/{user}/role', [UserManagementController::class, 'updateRole']);
    Route::get('/roles', [RolePermissionController::class, 'index']);

    Route::put('/roles/{role}/permissions', [
        RolePermissionController::class,
        'updatePermissions'
    ]);
});
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/dashboard', function () {
        return response()->json([
            'message' => 'Dashboard data'
        ]);
    })->middleware('can:view_dashboard');


    // **********************************  /organizations
    // List organizations
    Route::get('/organizations', [OrganizationController::class, 'index'])
        ->middleware('can:view_organizations');

    // Export organizations CSV
    Route::get('/organizations/export', [OrganizationController::class, 'export'])
        ->middleware('can:view_organizations');

    // Show organization
    Route::get('/organizations/{organization}', [OrganizationController::class, 'show'])
        ->middleware('can:view_organizations');
    Route::post('/organizations/bulk-action', [OrganizationController::class, 'bulkAction'])
        ->name('organizations.bulk-action');
    // Organization management
    Route::middleware('can:manage_organizations')->group(function () {
        Route::post('/organizations', [OrganizationController::class, 'store']);
        Route::get('/organizations/{organization}', [OrganizationController::class, 'show']);
        Route::put('/organizations/{organization}', [OrganizationController::class, 'update']);
        Route::delete('/organizations/{organization}', [OrganizationController::class, 'destroy']);
        Route::patch('/organizations/{organization}/status', [OrganizationController::class, 'updateStatus']);
    });



    // AI Agent routes
    Route::middleware('can:view_agents')->group(function () {
        Route::get('/agents', [AiAgentController::class, 'index']);
        Route::get('/agents/export', [AiAgentController::class, 'export'])
            ->middleware('can:view_agents');
        Route::get('/agents/{aiAgent}', [AiAgentController::class, 'show']);
    });

    Route::middleware('can:manage_agents')->group(function () {
        Route::post('/agents', [AiAgentController::class, 'store']);
        Route::put('/agents/{aiAgent}', [AiAgentController::class, 'update']);
        Route::delete('/agents/{aiAgent}', [AiAgentController::class, 'destroy']);
        Route::patch('/agents/{aiAgent}/status', [AiAgentController::class, 'updateStatus']);
    });


    // **********************************  /transactions
    Route::get('/transactions', function () {
        return response()->json([
            'message' => 'Transactions data'
        ]);
    })->middleware('can:view_transactions');

    Route::apiResource('packages', PackageController::class);

    Route::prefix('organizations/{organization}/wallet')
        ->group(function () {
            Route::get('/', [WalletController::class, 'show']);
            Route::get('/transactions', [WalletController::class, 'transactions']);
            Route::post('/adjust', [WalletController::class, 'adjust']);
        });



    Route::post(
        '/organizations/{organization}/checkout',
        [PaymentController::class, 'checkout']
    );

    Route::post(
        '/stripe/webhook',
        [PaymentController::class, 'webhook']
    );

    Route::get(
        '/organizations/{organization}/payments',
        [PaymentController::class, 'history']
    );


    Route::post(
        '/call-transactions',
        [CallTransactionController::class, 'store']
    );
    Route::get(
        '/call-transactions',
        [CallTransactionController::class, 'index']
    );
    Route::get(
        '/call-transactions/summary',
        [CallTransactionController::class, 'summary']
    );
    Route::get(
        '/call-transactions/export',
        [CallTransactionController::class, 'export']
    );
    Route::get(
        '/call-transactions/organization-summary',
        [CallTransactionController::class, 'organizationSummary']
    );


    // Route::get('/dashboard/summary', [DashboardController::class, 'summary']);
    // Route::get(
    //     '/dashboard/monthly-finance',
    //     [DashboardController::class, 'monthlyFinance']
    // );

    Route::prefix('dashboard')->middleware('can:view_dashboard')->group(function () {
        Route::get('/summary', [DashboardController::class, 'summary']);
        Route::get('/monthly-finance', [DashboardController::class, 'monthlyFinance']);
        Route::get('/recent-transactions', [DashboardController::class, 'recentTransactions']);
    });



    Route::prefix('campaigns')
        ->middleware('can:manage_campaigns')
        ->group(function () {

            // Create campaign
            Route::post('/', [CampaignController::class, 'store']);
            Route::get('/{campaign}', [CampaignController::class, 'show']);
            Route::get('/', [CampaignController::class, 'index']);
            // Import contacts
            Route::post('/{campaign}/contacts/import', [
                CampaignController::class,
                'importContacts'
            ]);

            // Campaign progress and contacts
            Route::get('/{campaign}/progress', [
                CampaignController::class,
                'progress'
            ]);

            Route::get('/{campaign}/contacts', [
                CampaignController::class,
                'contacts'
            ]);

            // Campaign controls
            Route::post('/{campaign}/start', [CampaignController::class, 'start']);
            Route::post('/{campaign}/pause', [CampaignController::class, 'pause']);
            Route::post('/{campaign}/resume', [CampaignController::class, 'resume']);
            Route::post('/{campaign}/stop', [CampaignController::class, 'stop']);
            Route::get('/{campaign}/export', [
                CampaignController::class,
                'export'
            ]);
        });
});
