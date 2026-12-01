<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    protected $connection = 'homeease';

    public function up(): void
    {
        Schema::connection('homeease')->create('customer_otps', function (Blueprint $table) {
            $table->id();

            $table->string('phone', 20);
            $table->string('otp_hash');

            $table->timestamp('expires_at');
            $table->unsignedTinyInteger('attempts')->default(0);

            $table->timestamp('verified_at')->nullable();

            $table->timestamps();

            $table->index(['phone', 'verified_at'], 'customer_otp_phone_status_idx');
            $table->index('expires_at', 'customer_otp_expiry_idx');
        });
    }

    public function down(): void
    {
        Schema::connection('homeease')->dropIfExists('customer_otps');
    }
};
