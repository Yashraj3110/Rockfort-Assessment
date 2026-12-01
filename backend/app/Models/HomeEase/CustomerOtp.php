<?php

namespace App\Models\HomeEase;

use Illuminate\Database\Eloquent\Model;

class CustomerOtp extends Model
{
    protected $connection = 'homeease';

    protected $fillable = [
        'phone',
        'otp_hash',
        'expires_at',
        'attempts',
        'verified_at',
    ];

    protected $hidden = [
        'otp_hash',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'verified_at' => 'datetime',
    ];
}
