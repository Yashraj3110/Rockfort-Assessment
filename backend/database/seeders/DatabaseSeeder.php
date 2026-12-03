<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Create permissions and roles first
        $this->call([
            PermissionSeeder::class,
            RoleSeeder::class,
        ]);

        // Create organizations and demo data
        \App\Models\Organization::factory(50)->create();

        $this->call([
            AiAgentSeeder::class,
            CallTransactionSeeder::class,
            CampaignSeeder::class,
        ]);

        // Create Super Admin test account
        $user = User::updateOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'password' => Hash::make('password'),
            ]
        );

        // Assign Super Admin role
        $user->syncRoles(['Super Admin']);
    }
}
