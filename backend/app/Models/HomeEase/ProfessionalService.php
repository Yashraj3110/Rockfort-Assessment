<?php

namespace App\Models\HomeEase;

use Illuminate\Database\Eloquent\Model;

class ProfessionalService extends Model
{
    protected $connection = 'homeease';

    protected $table = 'professional_services';

    protected $fillable = [
        'professional_id',
        'service_id',
        'custom_price',
        'is_active',
    ];

    protected $casts = [
        'custom_price' => 'decimal:2',
        'is_active' => 'boolean',
    ];

    public function professional()
    {
        return $this->belongsTo(Professional::class, 'professional_id');
    }

    public function service()
    {
        return $this->belongsTo(Service::class, 'service_id');
    }
}
