<?php

namespace App\Models\HomeEase;

use Illuminate\Database\Eloquent\Model;

class Service extends Model
{
    protected $connection = 'homeease';

    protected $fillable = [
        'category_id',
        'name',
        'slug',
        'description',
        'price',
        'duration_minutes',
        'image',
        'is_active',
        'is_featured',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'is_active' => 'boolean',
        'is_featured' => 'boolean',
    ];

    public function category()
    {
        return $this->belongsTo(ServiceCategory::class, 'category_id');
    }
}
