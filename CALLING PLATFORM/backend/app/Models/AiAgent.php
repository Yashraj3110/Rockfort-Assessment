<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Models\Organization;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class AiAgent extends Model
{
    use SoftDeletes, HasFactory;

    protected $fillable = [
        'organization_id',
        'name',
        'phone_number',
        'direction',
        'connection_type',
        'voice',
        'languages',
        'status',
        'description',
        'call_transfer_enabled',
        'call_transfer_number',
        'outbound_number',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }
    protected function casts(): array
    {
        return [
            'languages' => 'array',
            'call_transfer_enabled' => 'boolean',
        ];
    }
    public function callTransactions()
    {
        return $this->hasMany(CallTransaction::class);
    }
}
