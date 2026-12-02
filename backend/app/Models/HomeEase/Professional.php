<?php

namespace App\Models\HomeEase;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Professional extends Model
{
    use SoftDeletes;

    protected $connection = 'homeease';

    protected $fillable = [
        'city_id',
        'name',
        'phone',
        'email',
        'profile_image',
        'bio',
        'rating',
        'total_reviews',
        'status',
        'is_available',
    ];

    protected $casts = [
        'rating' => 'decimal:2',
        'is_available' => 'boolean',
    ];

    public function city()
    {
        return $this->belongsTo(City::class);
    }

    public function services()
    {
        return $this->belongsToMany(
            Service::class,
            'professional_services'
        )->withPivot('custom_price', 'is_active')
            ->withTimestamps();
    }

    public function availabilities()
    {
        return $this->hasMany(ProfessionalAvailability::class);
    }

    public function reviews()
    {
        return $this->hasMany(BookingReview::class);
    }
}
