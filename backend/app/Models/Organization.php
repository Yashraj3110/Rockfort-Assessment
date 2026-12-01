<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Organization extends Model
{
    use SoftDeletes, HasFactory;
    protected $fillable = [
        'name',
        'email',
        'phone',
        'company_name',
        'status',
        'website',
        'address',
        'sms_enabled',
        'call_transfer_enabled',
        'caller_memory_enabled',
    ];

    public function agents()
    {
        return $this->hasMany(AiAgent::class);
    }
    protected function casts(): array
    {
        return [
            'sms_enabled' => 'boolean',
            'call_transfer_enabled' => 'boolean',
            'caller_memory_enabled' => 'boolean',
        ];
    }

    public function aiAgents()
    {
        return $this->hasMany(AiAgent::class);
    }

    public function wallet()
    {
        return $this->hasOne(Wallet::class);
    }
    public function payments()
    {
        return $this->hasMany(Payment::class);
    }
    public function transactions()
    {
        return $this->hasMany(CallTransaction::class);
    }
}
