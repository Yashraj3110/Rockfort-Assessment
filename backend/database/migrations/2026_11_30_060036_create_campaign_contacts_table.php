<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */

    public function up(): void
    {
        Schema::create('campaign_contacts', function (Blueprint $table) {
            $table->id();

            $table->foreignId('campaign_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->string('phone_number', 20);
            $table->string('name')->nullable();
            $table->text('context')->nullable();

            // Stores additional CSV/Excel columns
            $table->json('custom_fields')->nullable();

            $table->enum('status', [
                'pending',
                'dialing',
                'in_progress',
                'ended',
                'declined',
                'unanswered',
                'failed',
                'cancelled',
            ])->default('pending');

            $table->unsignedInteger('attempts')->default(0);
            $table->unsignedInteger('duration')->default(0);

            $table->timestamp('last_attempt_at')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('ended_at')->nullable();

            $table->text('failure_reason')->nullable();

            $table->timestamps();

            // A number can appear only once in a campaign
            $table->unique(
                ['campaign_id', 'phone_number'],
                'campaign_contact_unique_phone'
            );

            $table->index(['campaign_id', 'status']);
            $table->index('phone_number');
        });
    }


    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('campaign_contacts');
    }
};
