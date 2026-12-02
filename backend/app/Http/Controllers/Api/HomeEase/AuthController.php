<?php

namespace App\Http\Controllers\Api\HomeEase;

use App\Http\Controllers\Controller;

use App\Models\HomeEase\Customer as HomeEaseCustomer;
use App\Models\HomeEase\CustomerOtp as HomeEaseCustomerOtp;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class AuthController extends Controller
{
    // Send OTP to customer phone
    public function sendOtp(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'phone' => ['required', 'string', 'regex:/^\+[1-9]\d{7,14}$/'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $phone = $request->phone;

        // Invalidate previous OTPs for this phone
        HomeEaseCustomerOtp::where('phone', $phone)
            ->delete();

        // Fixed OTP for development only
        $otp = '123456';

        HomeEaseCustomerOtp::create([
            'phone' => $phone,
            'otp_hash' => Hash::make($otp),
            'expires_at' => now()->addMinutes(5),
            'attempts' => 0,
        ]);

        $response = [
            'message' => 'OTP sent successfully.',
        ];

        // Never expose OTP in production
        if (app()->environment('local')) {
            $response['development_otp'] = $otp;
        }

        return response()->json($response);
    }

    // Verify OTP and login customer
    public function verifyOtp(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'phone' => ['required', 'string', 'regex:/^\+[1-9]\d{7,14}$/'],
            'otp' => ['required', 'digits:6'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $otpRecord = HomeEaseCustomerOtp::where('phone', $request->phone)
            ->whereNull('verified_at')
            ->latest('id')
            ->first();

        if (!$otpRecord) {
            return response()->json([
                'message' => 'OTP not found. Please request a new OTP.',
            ], 404);
        }

        if ($otpRecord->expires_at->isPast()) {
            $otpRecord->delete();

            return response()->json([
                'message' => 'OTP expired. Please request a new OTP.',
            ], 422);
        }

        if ($otpRecord->attempts >= 5) {
            return response()->json([
                'message' => 'Maximum OTP attempts reached. Request a new OTP.',
            ], 429);
        }

        if (!Hash::check($request->otp, $otpRecord->otp_hash)) {
            $otpRecord->increment('attempts');

            return response()->json([
                'message' => 'Invalid OTP.',
                'remaining_attempts' => max(0, 4 - $otpRecord->attempts),
            ], 422);
        }

        DB::connection('homeease')->transaction(function () use ($otpRecord) {
            $otpRecord->update([
                'verified_at' => now(),
            ]);
        });

        $customer = HomeEaseCustomer::firstOrCreate(
            ['phone' => $request->phone],
            ['phone_verified_at' => now()]
        );

        if (!$customer->phone_verified_at) {
            $customer->update([
                'phone_verified_at' => now(),
            ]);
        }

        $token = $customer->createToken('homeease-mobile')->plainTextToken;

        return response()->json([
            'message' => 'Login successful.',
            'token' => $token,
            'customer' => $customer,
        ]);
    }

    public function me(Request $request)
    {
        return response()->json([
            'success' => true,
            'customer' => $request->user(),
        ]);
    }

    public function updateProfile(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['nullable', 'email', 'max:255'],
        ]);

        $customer = $request->user();
        $customer->update([
            'name' => trim($validated['name']),
            'email' => isset($validated['email']) && trim((string) $validated['email']) !== ''
                ? trim((string) $validated['email'])
                : null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully.',
            'customer' => $customer->fresh(),
        ]);
    }

    public function logout(Request $request)
    {
        $token = $request->user()?->currentAccessToken();
        if ($token && method_exists($token, 'delete')) {
            $token->delete();
        }

        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully.',
        ]);
    }
}
