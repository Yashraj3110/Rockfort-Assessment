
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    protected $connection = 'homeease';

    public function up(): void
    {
        Schema::connection('homeease')->create('professional_services', function (Blueprint $table) {
            $table->id();

            $table->foreignId('professional_id')
                ->constrained('professionals')
                ->cascadeOnDelete();

            $table->foreignId('service_id')
                ->constrained('services')
                ->cascadeOnDelete();

            $table->decimal('custom_price', 10, 2)->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();

            $table->unique(['professional_id', 'service_id']);

            $table->index(['service_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::connection('homeease')->dropIfExists('professional_services');
    }
};
