<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // Fetch all permissions
        $allPermissions = Permission::where('guard_name', 'web')->get();

        // Create roles
        $superAdmin = Role::firstOrCreate([
            'name' => 'Super Admin',
            'guard_name' => 'web',
        ]);

        $finance = Role::firstOrCreate([
            'name' => 'Finance',
            'guard_name' => 'web',
        ]);

        $support = Role::firstOrCreate([
            'name' => 'Support',
            'guard_name' => 'web',
        ]);

        // Super Admin gets all permissions
        $superAdmin->syncPermissions($allPermissions);

        // Finance permissions
        $finance->syncPermissions([
            'view_dashboard',
            'view_organizations',
            'view_packages',
            'view_wallets',
            'view_payments',
            'view_finance',
            'view_transactions',
        ]);

        // Support permissions
        $support->syncPermissions([
            'view_dashboard',
            'view_organizations',
            'view_agents',
            'view_campaigns',
            'manage_campaigns',
        ]);

        app()[PermissionRegistrar::class]->forgetCachedPermissions();
    }
}
