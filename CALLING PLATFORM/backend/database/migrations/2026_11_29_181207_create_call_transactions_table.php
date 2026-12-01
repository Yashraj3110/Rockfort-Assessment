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
        Schema::create('call_transactions', function (Blueprint $table) {
            $table->id();

            $table->foreignId('organization_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->foreignId('ai_agent_id')
                ->constrained('ai_agents')
                ->cascadeOnDelete();

            $table->string('call_id')->unique();

            $table->unsignedInteger('duration')->default(0);

            $table->decimal('platform_cost', 12, 4)->default(0);
            $table->decimal('organization_revenue', 12, 4)->default(0);
            $table->decimal('profit', 12, 4)->default(0);

            $table->enum('status', [
                'completed',
                'failed',
                'unanswered',
                'declined',
            ]);

            $table->timestamp('started_at')->nullable();
            $table->timestamp('ended_at')->nullable();

            $table->timestamps();

            $table->index(['organization_id', 'created_at']);
            $table->index(['ai_agent_id', 'created_at']);
            $table->index(['status', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('call_transactions');
    }
};
