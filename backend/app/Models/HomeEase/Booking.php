<?php

namespace App\Models\HomeEase;

use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    protected $connection = 'homeease';

    protected $fillable = [
        'booking_reference',
        'customer_id',
        'professional_id',
        'address_id',
        'city_id',
        'booking_date',
        'start_time',
        'end_time',
        'subtotal',
        'tax_amount',
        'discount_amount',
        'total_amount',
        'status',
        'payment_status',
        'payment_method',
        'payment_reference',
        'customer_notes',
        'cancellation_reason',
        'cancelled_at',
        'completed_at',
    ];

    protected $casts = [
        'booking_date' => 'date',
        'subtotal' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'total_amount' => 'decimal:2',
        'cancelled_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function professional()
    {
        return $this->belongsTo(Professional::class);
    }

    public function address()
    {
        return $this->belongsTo(CustomerAddress::class, 'address_id');
    }

    public function city()
    {
        return $this->belongsTo(City::class);
    }

    public function items()
    {
        return $this->hasMany(BookingItem::class);
    }

    public function review()
    {
        return $this->hasOne(BookingReview::class);
    }
}
