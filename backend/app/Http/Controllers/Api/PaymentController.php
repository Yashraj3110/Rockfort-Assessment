<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Organization;
use App\Models\Package;
use App\Models\Payment;
use Illuminate\Http\Request;
use Stripe\StripeClient;
use App\Models\Wallet;
use Illuminate\Support\Facades\DB;
use Stripe\Webhook;

class PaymentController extends Controller
{
    public function checkout(Request $request, Organization $organization)
    {
        $validated = $request->validate([
            'package_id' => 'required|exists:packages,id',
        ]);

        $package = Package::where('is_active', true)
            ->findOrFail($validated['package_id']);

        $stripe = new StripeClient(config('services.stripe.secret'));

        // Save a pending payment before opening Stripe Checkout.
        $payment = Payment::create([
            'organization_id' => $organization->id,
            'package_id' => $package->id,
            'amount' => $package->price,
            'credits' => $package->credits,
            'currency' => 'inr',
            'status' => 'pending',
        ]);

        try {
            $session = $stripe->checkout->sessions->create([
                'mode' => 'payment',
                'line_items' => [[
                    'price_data' => [
                        'currency' => 'inr',
                        'product_data' => [
                            'name' => $package->name,
                        ],
                        'unit_amount' => (int) round(
                            (float) $package->price * 100
                        ),
                    ],
                    'quantity' => 1,
                ]],
                'success_url' => config('app.frontend_url')
                    . '/payment/success?session_id={CHECKOUT_SESSION_ID}',
                'cancel_url' => config('app.frontend_url')
                    . '/payment/cancel',
                'metadata' => [
                    'payment_id' => (string) $payment->id,
                    'organization_id' => (string) $organization->id,
                ],
            ]);

            $payment->update([
                'stripe_session_id' => $session->id,
            ]);

            return response()->json([
                'success' => true,
                'checkout_url' => $session->url,
            ]);
        } catch (\Throwable $e) {
            $payment->update(['status' => 'failed']);

            report($e);

            return response()->json([
                'message' => 'Unable to create Stripe checkout session.',
            ], 500);
        }
    }

    public function webhook(Request $request)
    {
        $payload = $request->getContent();
        $signature = $request->header('Stripe-Signature');

        try {
            $event = Webhook::constructEvent(
                $payload,
                $signature,
                config('services.stripe.webhook_secret')
            );
        } catch (\UnexpectedValueException $e) {
            return response()->json(['message' => 'Invalid payload.'], 400);
        } catch (\Stripe\Exception\SignatureVerificationException $e) {
            return response()->json(['message' => 'Invalid signature.'], 400);
        }

        if ($event->type !== 'checkout.session.completed') {
            return response()->json(['received' => true]);
        }

        $session = $event->data->object;

        if ($session->payment_status !== 'paid') {
            return response()->json(['received' => true]);
        }

        DB::transaction(function () use ($session) {
            $payment = Payment::where(
                'stripe_session_id',
                $session->id
            )->lockForUpdate()->first();

            if (!$payment || $payment->status === 'paid') {
                return;
            }

            // Verify the amount and currency against the database record.
            $expectedAmount = (int) round((float) $payment->amount * 100);

            if (
                (int) $session->amount_total !== $expectedAmount ||
                strtolower($session->currency) !== strtolower($payment->currency)
            ) {
                throw new \RuntimeException('Stripe payment amount mismatch.');
            }

            $wallet = Wallet::firstOrCreate(
                ['organization_id' => $payment->organization_id],
                ['balance' => 0]
            );

            $wallet = Wallet::whereKey($wallet->id)
                ->lockForUpdate()
                ->firstOrFail();

            $newBalance = (float) $wallet->balance + (int) $payment->credits;

            $wallet->update([
                'balance' => $newBalance,
            ]);

            $wallet->transactions()->create([
                'organization_id' => $payment->organization_id,
                'package_id' => $payment->package_id,
                'type' => 'credit',
                'credits' => $payment->credits,
                'balance_after' => $newBalance,
                'source' => 'stripe',
                'reference' => $session->id,
                'description' => 'Credit package purchase',
            ]);

            $payment->update([
                'status' => 'paid',
                'stripe_payment_intent_id' => $session->payment_intent,
                'paid_at' => now(),
            ]);
        });

        return response()->json(['received' => true]);
    }


    public function history(Organization $organization)
    {
        $payments = Payment::where('organization_id', $organization->id)
            ->with('package:id,name,credits')
            ->latest()
            ->paginate(10);

        return response()->json($payments);
    }
}
