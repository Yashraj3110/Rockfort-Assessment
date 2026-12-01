<?php

namespace App\Http\Controllers\Api\HomeEase;

use App\Http\Controllers\Controller;
use App\Models\HomeEase\CustomerAddress;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CustomerAddressController extends Controller
{
    // List logged-in customer's addresses
    public function index(Request $request)
    {
        $addresses = $request->user()
            ->addresses()
            ->with('city:id,name,state')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'data' => $addresses,
        ]);
    }

    // Save a new address
    public function store(Request $request)
    {
        $validated = $request->validate([
            'city_id' => ['required', 'integer', 'exists:homeease.cities,id'],
            'label' => ['required', 'string', 'max:50'],
            'contact_name' => ['required', 'string', 'max:100'],
            'contact_phone' => ['required', 'string', 'max:20'],
            'address_line' => ['required', 'string', 'max:500'],
            'landmark' => ['nullable', 'string', 'max:255'],
            'postal_code' => ['required', 'string', 'max:10'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'is_default' => ['sometimes', 'boolean'],
        ]);

        $customer = $request->user();

        $address = DB::connection('homeease')->transaction(function () use ($customer, $validated) {
            $hasAddress = $customer->addresses()->exists();

            $makeDefault = !$hasAddress || ($validated['is_default'] ?? false);

            if ($makeDefault) {
                $customer->addresses()->lockForUpdate()->update([
                    'is_default' => false,
                ]);
            }

            $validated['is_default'] = $makeDefault;

            return $customer->addresses()->create($validated);
        });

        return response()->json([
            'success' => true,
            'message' => 'Address saved successfully.',
            'data' => $address->load('city:id,name,state'),
        ], 201);
    }

    // Update an existing address
    public function update(Request $request, $id)
    {
        $address = $request->user()->addresses()->findOrFail($id);

        $validated = $request->validate([
            'city_id' => ['sometimes', 'required', 'integer', 'exists:homeease.cities,id'],
            'label' => ['sometimes', 'required', 'string', 'max:50'],
            'contact_name' => ['sometimes', 'required', 'string', 'max:100'],
            'contact_phone' => ['sometimes', 'required', 'string', 'max:20'],
            'address_line' => ['sometimes', 'required', 'string', 'max:500'],
            'landmark' => ['nullable', 'string', 'max:255'],
            'postal_code' => ['sometimes', 'required', 'string', 'max:10'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'is_default' => ['sometimes', 'boolean'],
        ]);

        DB::connection('homeease')->transaction(function () use ($request, $address, $validated) {
            if ($validated['is_default'] ?? false) {
                $request->user()->addresses()->lockForUpdate()->update([
                    'is_default' => false,
                ]);
            }

            $address->update($validated);
        });

        return response()->json([
            'success' => true,
            'message' => 'Address updated successfully.',
            'data' => $address->fresh()->load('city:id,name,state'),
        ]);
    }

    // Set an address as default
    public function setDefault(Request $request, $id)
    {
        $customer = $request->user();

        DB::connection('homeease')->transaction(function () use ($customer, $id) {
            $customer->addresses()->lockForUpdate()->update([
                'is_default' => false,
            ]);

            $address = $customer->addresses()->findOrFail($id);

            $address->update([
                'is_default' => true,
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Default address updated successfully.',
        ]);
    }

    // Delete an address
    public function destroy(Request $request, $id)
    {
        $customer = $request->user();

        $address = $customer->addresses()->findOrFail($id);
        $wasDefault = $address->is_default;

        DB::connection('homeease')->transaction(function () use ($customer, $address, $wasDefault) {
            $address->delete();

            if ($wasDefault) {
                $nextAddress = $customer->addresses()
                    ->orderBy('id')
                    ->first();

                $nextAddress?->update([
                    'is_default' => true,
                ]);
            }
        });

        return response()->json([
            'success' => true,
            'message' => 'Address deleted successfully.',
        ]);
    }
}
