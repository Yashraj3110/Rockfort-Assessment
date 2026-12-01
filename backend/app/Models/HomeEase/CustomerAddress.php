<?php

namespace App\Models\HomeEase;

use Illuminate\Database\Eloquent\Model;

class CustomerAddress extends Model
{
    protected $connection = 'homeease';

    protected $fillable = [
        'customer_id',
        'city_id',
        'label',
        'contact_name',
        'contact_phone',
        'address_line',
        'landmark',
        'postal_code',
        'latitude',
        'longitude',
        'is_default',
    ];

    protected $casts = [
        'latitude' => 'decimal:7',
        'longitude' => 'decimal:7',
        'is_default' => 'boolean',
    ];

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function city()
    {
        return $this->belongsTo(City::class);
    }
}
