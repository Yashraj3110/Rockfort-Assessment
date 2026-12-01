<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    protected $connection = 'homeease';

    public function up(): void
    {
        Schema::connection('homeease')->create('professional_availabilities', function (Blueprint $table) {
            $table->id();

            $table->foreignId('professional_id')
                ->constrained('professionals')
                ->cascadeOnDelete();

            // ISO weekday: Monday = 1, Sunday = 7
            $table->unsignedTinyInteger('day_of_week');

            $table->time('start_time');
            $table->time('end_time');

            $table->boolean('is_available')->default(true);

            $table->timestamps();

            $table->index(
                ['professional_id', 'day_of_week', 'is_available'],
                'prof_avail_lookup_idx'
            );
        });
    }

    public function down(): void
    {
        Schema::connection('homeease')->dropIfExists('professional_availabilities');
    }
};
