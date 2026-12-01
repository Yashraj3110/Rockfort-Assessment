<?php

namespace App\Models\HomeEase;

use Illuminate\Database\Eloquent\Model;

class ProfessionalAvailability extends Model
{
    protected $connection = 'homeease';

    protected $fillable = [
        'professional_id',
        'day_of_week',
        'start_time',
        'end_time',
        'is_available',
    ];

    protected $casts = [
        'day_of_week' => 'integer',
        'is_available' => 'boolean',
    ];

    public function professional()
    {
        return $this->belongsTo(Professional::class);
    }
}
