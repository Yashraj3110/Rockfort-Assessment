
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('organizations', function (Blueprint $table) {
            $table->index('status', 'organizations_status_index');
            $table->index('created_at', 'organizations_created_at_index');
        });

        Schema::table('ai_agents', function (Blueprint $table) {
            $table->index('status', 'ai_agents_status_index');

            $table->index(
                ['organization_id', 'status'],
                'ai_agents_org_status_index'
            );

            $table->index(
                ['direction', 'status'],
                'ai_agents_direction_status_index'
            );
        });

        Schema::table('campaigns', function (Blueprint $table) {
            $table->index('created_at', 'campaigns_created_at_index');
        });
    }

    public function down(): void
    {
        Schema::table('organizations', function (Blueprint $table) {
            $table->dropIndex('organizations_status_index');
            $table->dropIndex('organizations_created_at_index');
        });

        Schema::table('ai_agents', function (Blueprint $table) {
            $table->dropIndex('ai_agents_status_index');
            $table->dropIndex('ai_agents_org_status_index');
            $table->dropIndex('ai_agents_direction_status_index');
        });

        Schema::table('campaigns', function (Blueprint $table) {
            $table->dropIndex('campaigns_created_at_index');
        });
    }
};
