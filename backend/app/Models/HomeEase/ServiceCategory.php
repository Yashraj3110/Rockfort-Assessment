<?php

namespace App\Models\HomeEase;

use Illuminate\Database\Eloquent\Model;

class ServiceCategory extends Model
{
    protected $connection = 'homeease';

    protected $fillable = [
        'name',
        'slug',
        'description',
        'image',
        'icon',
        'is_active',
        'sort_order',
    ];

    public function services()
    {
        return $this->hasMany(Service::class, 'category_id');
    }
}
