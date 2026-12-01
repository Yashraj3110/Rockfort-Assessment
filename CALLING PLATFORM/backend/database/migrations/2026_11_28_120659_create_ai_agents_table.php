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

        Schema::create('ai_agents', function (Blueprint $table) {
            $table->id();

            $table->foreignId('organization_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->string('name');
            $table->string('phone_number')->nullable();

            // Calling configuration
            $table->enum('direction', ['inbound', 'outbound']);
            $table->enum('connection_type', ['sip', 'web']);

            // AI configuration
            $table->string('voice')->nullable();
            $table->json('languages')->nullable();

            // Agent status
            $table->enum('status', ['active', 'inactive'])
                ->default('active');

            $table->text('description')->nullable();
            $table->boolean('call_transfer_enabled')->default(false);
            $table->string('call_transfer_number')->nullable();
            $table->string('outbound_number')->nullable();


            $table->timestamps();
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ai_agents');
    }
};
