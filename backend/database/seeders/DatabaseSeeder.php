<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Clear Spatie permission cache
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // Create organizations and related data
        \App\Models\Organization::factory(50)->create();

        $this->call([
            AiAgentSeeder::class,
            CallTransactionSeeder::class,
            CampaignSeeder::class,
        ]);

        // Create Admin role if it doesn't exist
        $role = Role::firstOrCreate([
            'name' => 'Admin',
            'guard_name' => 'web',
        ]);

        // Create or update test user
        $user = User::updateOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'password' => Hash::make('password'),
            ]
        );

        // Assign Admin role
        $user->syncRoles([$role]);
    }
}
