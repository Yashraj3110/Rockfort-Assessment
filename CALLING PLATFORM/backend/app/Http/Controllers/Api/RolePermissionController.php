<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;

class RolePermissionController extends Controller
{
    // Get all roles, permissions and permissions assigned to each role.
    public function index()
    {
        $roles = Role::where('guard_name', 'web')
            ->with('permissions:id,name')
            ->orderBy('id')
            ->get(['id', 'name', 'guard_name']);

        $permissions = Permission::where('guard_name', 'web')
            ->orderBy('name')
            ->get(['id', 'name']);

        return response()->json([
            'success' => true,
            'data' => [
                'roles' => $roles,
                'permissions' => $permissions,
            ],
        ]);
    }

    // Assign or remove permissions for a selected role.
    public function updatePermissions(Request $request, Role $role)
    {
        // Only manage roles using the web guard.
        abort_if($role->guard_name !== 'web', 404);

        $validated = $request->validate([
            'permissions' => ['required', 'array'],
            'permissions.*' => [
                'required',
                'string',
                'distinct',
                Rule::exists('permissions', 'name')
                    ->where('guard_name', 'web'),
            ],
        ]);

        // Sync replaces the existing permissions with the submitted list.
        $role->syncPermissions($validated['permissions']);

        return response()->json([
            'success' => true,
            'message' => 'Role permissions updated successfully.',
            'data' => [
                'role' => $role->name,
                'permissions' => $role->fresh()->getPermissionNames(),
            ],
        ]);
    }
}
