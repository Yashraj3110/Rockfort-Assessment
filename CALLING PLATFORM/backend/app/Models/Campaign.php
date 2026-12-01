<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Campaign extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'organization_id',
        'ai_agent_id',
        'name',
        'outbound_number',
        'status',
        'original_file_name',
        'file_path',
        'total_contacts',
        'started_at',
        'completed_at',
        'created_by',
    ];

    protected $casts = [
        'total_contacts' => 'integer',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    // Campaign statuses
    const STATUS_DRAFT = 'draft';
    const STATUS_QUEUED = 'queued';
    const STATUS_RUNNING = 'running';
    const STATUS_PAUSED = 'paused';
    const STATUS_STOPPED = 'stopped';
    const STATUS_COMPLETED = 'completed';
    const STATUS_FAILED = 'failed';

    // Campaign belongs to an organization
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    // Campaign belongs to an AI agent
    public function agent(): BelongsTo
    {
        return $this->belongsTo(AiAgent::class, 'ai_agent_id');
    }

    // Campaign belongs to the user who created it
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    // Campaign contains multiple contacts
    public function contacts(): HasMany
    {
        return $this->hasMany(CampaignContact::class);
    }
}
