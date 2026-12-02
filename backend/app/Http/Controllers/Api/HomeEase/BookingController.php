<?php

namespace App\Http\Controllers\Api\HomeEase;

use App\Http\Controllers\Controller;
use App\Models\HomeEase\Professional;
use App\Models\HomeEase\ProfessionalAvailability;
use App\Models\HomeEase\ProfessionalService;
use App\Models\HomeEase\Booking;
use App\Models\HomeEase\BookingReview;
use App\Models\HomeEase\Service;
use Carbon\Carbon;
use Illuminate\Http\Request;
use App\Models\HomeEase\CustomerAddress;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
class BookingController extends Controller
{
    private function bookingRelations(): array
    {
        return [
            'items',
            'professional:id,name,phone,rating,total_reviews',
            'address.city:id,name,state',
            'city:id,name,state',
            'review',
        ];
    }

    public function index(Request $request)
    {
        $request->validate([
            'status' => ['nullable', 'string', 'in:upcoming,pending,assigned,in_progress,completed,cancelled'],
        ]);

        $status = $request->input('status');

        $bookings = $request->user()
            ->bookings()
            ->with($this->bookingRelations())
            ->when($status, function ($query, $status) {
                if ($status === 'upcoming') {
                    $query->whereIn('status', ['pending', 'assigned', 'in_progress']);
                } else {
                    $query->where('status', $status);
                }
            })
            ->orderByDesc('booking_date')
            ->orderByDesc('start_time')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $bookings,
        ]);
    }

    public function show(Request $request, $id)
    {
        $booking = $request->user()
            ->bookings()
            ->with($this->bookingRelations())
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $booking,
        ]);
    }

    public function cancel(Request $request, $id)
    {
        $validated = $request->validate([
            'cancellation_reason' => ['nullable', 'string', 'max:500'],
        ]);

        $booking = DB::connection('homeease')->transaction(function () use ($request, $id, $validated) {
            $booking = $request->user()
                ->bookings()
                ->lockForUpdate()
                ->findOrFail($id);

            if (!in_array($booking->status, ['pending', 'assigned'], true)) {
                abort(422, 'Only pending or assigned bookings can be cancelled.');
            }

            $booking->update([
                'status' => 'cancelled',
                'cancellation_reason' => trim((string) ($validated['cancellation_reason'] ?? '')) ?: 'Cancelled by customer',
                'cancelled_at' => now(),
            ]);

            return $booking->fresh()->load($this->bookingRelations());
        });

        return response()->json([
            'success' => true,
            'message' => 'Booking cancelled successfully.',
            'data' => $booking,
        ]);
    }

    public function review(Request $request, $id)
    {
        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'review' => ['nullable', 'string', 'max:1000'],
        ]);

        $booking = DB::connection('homeease')->transaction(function () use ($request, $id, $validated) {
            $booking = $request->user()
                ->bookings()
                ->lockForUpdate()
                ->findOrFail($id);

            if ($booking->status !== 'completed') {
                abort(422, 'Only completed bookings can be reviewed.');
            }

            if ($booking->review()->exists()) {
                abort(422, 'You have already reviewed this booking.');
            }

            BookingReview::create([
                'booking_id' => $booking->id,
                'customer_id' => $request->user()->id,
                'professional_id' => $booking->professional_id,
                'rating' => (int) $validated['rating'],
                'review' => trim((string) ($validated['review'] ?? '')) ?: null,
            ]);

            $stats = BookingReview::where('professional_id', $booking->professional_id)
                ->selectRaw('COUNT(*) as total, AVG(rating) as avg_rating')
                ->first();

            Professional::where('id', $booking->professional_id)->update([
                'total_reviews' => (int) ($stats->total ?? 0),
                'rating' => round((float) ($stats->avg_rating ?? 0), 2),
            ]);

            return $booking->fresh()->load($this->bookingRelations());
        });

        return response()->json([
            'success' => true,
            'message' => 'Thank you for rating your booking!',
            'data' => $booking,
        ], 201);
    }

    public function availableSlots(Request $request)
    {
        $validated = $request->validate([
            'service_id' => 'required|exists:homeease.services,id',
            'city_id' => 'required|exists:homeease.cities,id',
            'date' => 'required|date|after_or_equal:today',
        ]);

        $service = Service::where('id', $validated['service_id'])
            ->where('is_active', true)
            ->firstOrFail();

        $dayOfWeek = Carbon::parse($validated['date'])->dayOfWeekIso;

        $professionals = Professional::where('city_id', $validated['city_id'])
            ->where('status', 'active')
            ->where('is_available', true)
            ->whereHas('services', function ($query) use ($service) {
                $query->where('services.id', $service->id)
                    ->where('professional_services.is_active', true);
            })
            ->with(['availabilities' => function ($query) use ($dayOfWeek) {
                $query->where('day_of_week', $dayOfWeek)
                    ->where('is_available', true);
            }])
            ->get();

        $slots = [];

        foreach ($professionals as $professional) {
            foreach ($professional->availabilities as $availability) {
                $start = Carbon::parse($validated['date'] . ' ' . $availability->start_time);
                $end = Carbon::parse($validated['date'] . ' ' . $availability->end_time);

                while ($start->copy()->addMinutes($service->duration_minutes)->lte($end)) {
                    $slotStart = $start->copy();
                    $slotEnd = $start->copy()->addMinutes($service->duration_minutes);

                    $hasConflict = Booking::where('professional_id', $professional->id)
                        ->whereDate('booking_date', $validated['date'])
                        ->whereIn('status', ['pending', 'assigned', 'in_progress'])
                        ->where('start_time', '<', $slotEnd->format('H:i:s'))
                        ->where('end_time', '>', $slotStart->format('H:i:s'))
                        ->exists();

                    if (!$hasConflict && $slotStart->isFuture()) {
                        $slots[] = [
                            'professional_id' => $professional->id,
                            'professional_name' => $professional->name,
                            'start_time' => $slotStart->format('H:i'),
                            'end_time' => $slotEnd->format('H:i'),
                        ];
                    }

                    $start->addMinutes(60);
                }
            }
        }

        return response()->json([
            'success' => true,
            'date' => $validated['date'],
            'service_duration' => $service->duration_minutes,
            'slots' => $slots,
        ]);
    }


    public function store(Request $request)
    {
        $validated = $request->validate([
            'professional_id' => 'nullable|integer|exists:homeease.professionals,id',
            'address_id' => 'required|integer|exists:homeease.customer_addresses,id',
            'booking_date' => 'required|date|after_or_equal:today',
            'start_time' => 'required|date_format:H:i',
            'service_ids' => 'required|array|min:1',
            'service_ids.*' => 'required|integer|distinct|exists:homeease.services,id',
            'customer_notes' => 'nullable|string|max:1000',
        ]);

        $customer = $request->user();

        // Verify that the address belongs to the logged-in customer.
        $address = CustomerAddress::where('id', $validated['address_id'])
            ->where('customer_id', $customer->id)
            ->firstOrFail();

        $booking = DB::connection('homeease')->transaction(function () use ($validated, $customer, $address) {
            $services = Service::whereIn('id', $validated['service_ids'])
                ->where('is_active', true)
                ->get();

            if ($services->count() !== count($validated['service_ids'])) {
                abort(422, 'One or more services are unavailable.');
            }

            $duration = (int) $services->sum('duration_minutes');
            $start = Carbon::parse($validated['booking_date'] . ' ' . $validated['start_time']);
            $end = $start->copy()->addMinutes($duration);

            if ($start->lte(now())) {
                abort(422, 'Please select a future time slot.');
            }

            $dayOfWeek = $start->dayOfWeekIso;
            $startTimeStr = $start->format('H:i:s');
            $endTimeStr = $end->format('H:i:s');

            // Lock eligible professionals in ascending ID order to prevent deadlocks
            // and serialize concurrent requests competing for the last available pro.
            $candidateQuery = Professional::where('city_id', $address->city_id)
                ->where('status', 'active')
                ->where('is_available', true)
                ->when(!empty($validated['professional_id']), function ($query) use ($validated) {
                    $query->where('id', $validated['professional_id']);
                });

            foreach ($services as $service) {
                $candidateQuery->whereHas('services', function ($query) use ($service) {
                    $query->where('services.id', $service->id)
                        ->where('professional_services.is_active', true);
                });
            }

            $candidates = $candidateQuery
                ->whereHas('availabilities', function ($query) use ($dayOfWeek, $startTimeStr, $endTimeStr) {
                    $query->where('day_of_week', $dayOfWeek)
                        ->where('is_available', true)
                        ->where('start_time', '<=', $startTimeStr)
                        ->where('end_time', '>=', $endTimeStr);
                })
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($candidates->isEmpty()) {
                abort(422, 'No professionals are eligible for this service, city, or time slot.');
            }

            // Pick the highest-rated candidate without an overlapping active booking.
            $professional = $candidates
                ->sortByDesc('rating')
                ->first(function (Professional $candidate) use ($validated, $startTimeStr, $endTimeStr) {
                    return !Booking::where('professional_id', $candidate->id)
                        ->whereDate('booking_date', $validated['booking_date'])
                        ->whereIn('status', ['pending', 'assigned', 'in_progress'])
                        ->where('start_time', '<', $endTimeStr)
                        ->where('end_time', '>', $startTimeStr)
                        ->exists();
                });

            if (!$professional) {
                abort(409, 'This time slot has already been booked. No professionals remain available.');
            }

            $mappings = ProfessionalService::where('professional_id', $professional->id)
                ->whereIn('service_id', $services->pluck('id'))
                ->where('is_active', true)
                ->get()
                ->keyBy('service_id');

            $subtotal = 0;
            foreach ($services as $service) {
                $mapping = $mappings->get($service->id);
                $subtotal += (float) ($mapping?->custom_price ?? $service->price);
            }

            $booking = Booking::create([
                'booking_reference' => 'HE-' . strtoupper(Str::random(10)),
                'customer_id' => $customer->id,
                'professional_id' => $professional->id,
                'address_id' => $address->id,
                'city_id' => $address->city_id,
                'booking_date' => $validated['booking_date'],
                'start_time' => $startTimeStr,
                'end_time' => $endTimeStr,
                'subtotal' => $subtotal,
                'tax_amount' => 0,
                'discount_amount' => 0,
                'total_amount' => $subtotal,
                'status' => 'assigned',
                'payment_status' => 'pending',
                'customer_notes' => $validated['customer_notes'] ?? null,
            ]);

            foreach ($services as $service) {
                $price = $mappings->get($service->id)?->custom_price ?? $service->price;

                $booking->items()->create([
                    'service_id' => $service->id,
                    'service_name' => $service->name,
                    'quantity' => 1,
                    'unit_price' => $price,
                    'duration_minutes' => $service->duration_minutes,
                    'total_price' => $price,
                ]);
            }

            return $booking;
        });

        return response()->json([
            'success' => true,
            'message' => 'Booking confirmed and professional assigned.',
            'booking' => $booking->load($this->bookingRelations()),
        ], 201);
    }
}
