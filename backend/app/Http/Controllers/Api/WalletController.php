<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Organization;
use App\Models\Wallet;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class WalletController extends Controller
{
    public function show(Organization $organization)
    {
        $wallet = Wallet::firstOrCreate(
            ['organization_id' => $organization->id],
            ['balance' => 0]
        );

        return response()->json([
            'success' => true,
            'wallet' => $wallet,
        ]);
    }

    public function transactions(Organization $organization)
    {
        $wallet = Wallet::firstOrCreate(
            ['organization_id' => $organization->id],
            ['balance' => 0]
        );

        return response()->json(
            $wallet->transactions()
                ->with('package:id,name')
                ->latest()
                ->paginate(10)
        );
    }

    public function adjust(Request $request, Organization $organization)
    {
        $validated = $request->validate([
            'type' => 'required|in:credit,debit',
            'credits' => 'required|numeric|gt:0',
            'description' => 'nullable|string|max:500',
        ]);

        $result = DB::transaction(function () use (
            $validated,
            $organization
        ) {
            $wallet = Wallet::firstOrCreate(
                ['organization_id' => $organization->id],
                ['balance' => 0]
            );

            // Lock the wallet row before changing its balance.
            $wallet = Wallet::whereKey($wallet->id)
                ->lockForUpdate()
                ->firstOrFail();

            $credits = (float) $validated['credits'];
            $balance = (float) $wallet->balance;

            if ($validated['type'] === 'debit' && $balance < $credits) {
                throw ValidationException::withMessages([
                    'credits' => 'Insufficient wallet balance.',
                ]);
            }

            if ($validated['type'] === 'credit') {
                $balance += $credits;
            } else {
                $balance -= $credits;
            }

            $wallet->update([
                'balance' => $balance,
            ]);

            $wallet->transactions()->create([
                'organization_id' => $organization->id,
                'type' => $validated['type'],
                'credits' => $credits,
                'balance_after' => $balance,
                'source' => 'manual',
                'description' => $validated['description'] ?? null,
            ]);

            return $wallet->fresh();
        });

        return response()->json([
            'success' => true,
            'message' => 'Wallet updated successfully.',
            'wallet' => $result,
        ]);
    }
}
