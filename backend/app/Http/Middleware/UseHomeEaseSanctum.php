<?php

namespace App\Http\Middleware;

use App\Models\HomeEase\PersonalAccessToken;
use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\Sanctum;

class UseHomeEaseSanctum
{
    public function handle(Request $request, Closure $next)
    {
        $previousModel = Sanctum::$personalAccessTokenModel;
        $previousGuard = config('sanctum.guard');

        Sanctum::usePersonalAccessTokenModel(PersonalAccessToken::class);
        config(['sanctum.guard' => []]);

        try {
            return $next($request);
        } finally {
            Sanctum::usePersonalAccessTokenModel($previousModel);
            config(['sanctum.guard' => $previousGuard]);
        }
    }
}
