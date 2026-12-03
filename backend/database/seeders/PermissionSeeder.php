<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

class PermissionSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $permissions = [
            // Dashboard
            'view_dashboard',

            // Organizations
            'view_organizations',
            'manage_organizations',

            // AI Agents
            'view_agents',
            'manage_agents',

            // Packages
            'view_packages',
            'manage_packages',

            // Wallets and Payments
            'view_wallets',
            'view_payments',

            // Finance and Transactions
            'view_finance',
            'view_transactions',

            // Campaigns
            'view_campaigns',
            'manage_campaigns',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate([
                'name' => $permission,
                'guard_name' => 'web',
            ]);
        }

        app()[PermissionRegistrar::class]->forgetCachedPermissions();
    }
}
