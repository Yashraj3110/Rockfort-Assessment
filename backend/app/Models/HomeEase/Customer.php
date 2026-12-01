<?php

namespace App\Models\HomeEase;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Laravel\Sanctum\HasApiTokens;
class Customer extends Model
{
    use HasApiTokens, SoftDeletes;
    protected $connection = 'homeease';

    protected $fillable = [
        'name',
        'phone',
        'email',
        'phone_verified_at',
    ];

    protected $casts = [
        'phone_verified_at' => 'datetime',
    ];

    public function addresses()
    {
        return $this->hasMany(CustomerAddress::class);
    }
}
