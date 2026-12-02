<?php

namespace App\Models\HomeEase;

use Illuminate\Database\Eloquent\Model;

class BookingReview extends Model
{
    protected $connection = 'homeease';

    protected $fillable = [
        'booking_id',
        'customer_id',
        'professional_id',
        'rating',
        'review',
    ];

    protected $casts = [
        'rating' => 'integer',
    ];

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function professional()
    {
        return $this->belongsTo(Professional::class);
    }
}
