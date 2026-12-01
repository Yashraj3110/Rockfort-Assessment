
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    protected $connection = 'homeease';

    public function up(): void
    {
        Schema::connection('homeease')->create('professionals', function (Blueprint $table) {
            $table->id();

            $table->foreignId('city_id')
                ->constrained('cities')
                ->restrictOnDelete();

            $table->string('name');
            $table->string('phone', 20)->unique();
            $table->string('email')->nullable();

            $table->string('profile_image')->nullable();
            $table->text('bio')->nullable();

            $table->decimal('rating', 3, 2)->default(0);
            $table->unsignedInteger('total_reviews')->default(0);

            $table->enum('status', [
                'active',
                'inactive',
                'suspended'
            ])->default('active');

            $table->boolean('is_available')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->index(['city_id', 'status', 'is_available']);
        });
    }

    public function down(): void
    {
        Schema::connection('homeease')->dropIfExists('professionals');
    }
};
