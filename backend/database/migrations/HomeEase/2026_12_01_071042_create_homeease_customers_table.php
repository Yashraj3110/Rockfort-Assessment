<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    protected $connection = 'homeease';

    public function up(): void
    {
        Schema::connection('homeease')->create('customers', function (Blueprint $table) {
            $table->id();

            $table->string('name')->nullable();
            $table->string('phone', 20)->unique();
            $table->string('email')->nullable()->unique();

            $table->timestamp('phone_verified_at')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['phone_verified_at', 'deleted_at']);
        });
    }

    public function down(): void
    {
        Schema::connection('homeease')->dropIfExists('customers');
    }
};
