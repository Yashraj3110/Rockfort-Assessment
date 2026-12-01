<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CallTransaction extends Model
{
    protected $fillable = [
        'organization_id',
        'ai_agent_id',
        'call_id',
        'duration',
        'platform_cost',
        'organization_revenue',
        'profit',
        'status',
        'started_at',
        'ended_at',
    ];

    protected function casts(): array
    {
        return [
            'duration' => 'integer',
            'platform_cost' => 'decimal:4',
            'organization_revenue' => 'decimal:4',
            'profit' => 'decimal:4',
            'started_at' => 'datetime',
            'ended_at' => 'datetime',
        ];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function aiAgent(): BelongsTo
    {
        return $this->belongsTo(AiAgent::class);
    }
}
