<?php

namespace App\Models\HomeEase;

use Illuminate\Database\Eloquent\Model;

class City extends Model
{
    protected $connection = 'homeease';

    protected $fillable = [
        'name',
        'state',
        'country',
        'slug',
        'is_active',
    ];

    public function addresses()
    {
        return $this->hasMany(CustomerAddress::class);
    }

    public function professionals()
    {
        return $this->hasMany(Professional::class);
    }
}