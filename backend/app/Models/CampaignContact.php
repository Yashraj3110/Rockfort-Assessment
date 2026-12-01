<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CampaignContact extends Model
{
    protected $fillable = [
        'campaign_id',
        'phone_number',
        'name',
        'context',
        'custom_fields',
        'status',
        'attempts',
        'duration',
        'last_attempt_at',
        'started_at',
        'ended_at',
        'failure_reason',
    ];

    protected $casts = [
        'custom_fields' => 'array',
        'attempts' => 'integer',
        'duration' => 'integer',
        'last_attempt_at' => 'datetime',
        'started_at' => 'datetime',
        'ended_at' => 'datetime',
    ];

    // Contact statuses
    const STATUS_PENDING = 'pending';
    const STATUS_DIALING = 'dialing';
    const STATUS_IN_PROGRESS = 'in_progress';
    const STATUS_ENDED = 'ended';
    const STATUS_DECLINED = 'declined';
    const STATUS_UNANSWERED = 'unanswered';
    const STATUS_FAILED = 'failed';
    const STATUS_CANCELLED = 'cancelled';

    // Contact belongs to a campaign
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }
}
