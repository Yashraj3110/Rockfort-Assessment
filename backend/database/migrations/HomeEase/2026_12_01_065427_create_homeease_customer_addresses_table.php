
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    protected $connection = 'homeease';

    public function up(): void
    {
        Schema::connection('homeease')->create('customer_addresses', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('customer_id');
            $table->foreignId('city_id')
                ->constrained('cities')
                ->restrictOnDelete();

            $table->string('label')->default('Home');
            $table->string('contact_name');
            $table->string('contact_phone', 20);

            $table->text('address_line');
            $table->string('landmark')->nullable();
            $table->string('postal_code', 10);

            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();

            $table->boolean('is_default')->default(false);

            $table->timestamps();

            $table->index(['customer_id', 'is_default']);
            $table->index(['city_id', 'postal_code']);
        });
    }

    public function down(): void
    {
        Schema::connection('homeease')->dropIfExists('customer_addresses');
    }
};