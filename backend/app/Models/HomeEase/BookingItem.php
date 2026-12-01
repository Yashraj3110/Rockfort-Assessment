<?php

namespace App\Models\HomeEase;

use Illuminate\Database\Eloquent\Model;

class BookingItem extends Model
{
    protected $connection = 'homeease';

    protected $fillable = [
        'booking_id',
        'service_id',
        'service_name',
        'quantity',
        'unit_price',
        'duration_minutes',
        'total_price',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'unit_price' => 'decimal:2',
        'duration_minutes' => 'integer',
        'total_price' => 'decimal:2',
    ];

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    public function service()
    {
        return $this->belongsTo(Service::class);
    }
}
