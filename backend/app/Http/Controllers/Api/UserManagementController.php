<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserManagementController extends Controller
{
    // Display users with search, role filter and pagination.
    public function index(Request $request)
    {
        $users = User::query()
            ->with('roles:id,name')
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->when($request->role, function ($query, $role) {
                $query->role($role);
            })
            ->latest()
            ->paginate($request->integer('per_page', 10));

        return response()->json([
            'success' => true,
            'data' => $users,
        ]);
    }

    // Update a user's assigned role.
    public function updateRole(Request $request, User $user)
    {
        $validated = $request->validate([
            'role' => [
                'required',
                'string',
                Rule::exists('roles', 'name')->where('guard_name', 'web'),
            ],
        ]);

        // Prevent changing the role of the currently authenticated Super Admin.
        if ($request->user()->id === $user->id) {
            return response()->json([
                'message' => 'You cannot change your own role.',
            ], 422);
        }

        $user->syncRoles([$validated['role']]);

        return response()->json([
            'success' => true,
            'message' => 'User role updated successfully.',
            'data' => [
                'id' => $user->id,
                'roles' => $user->getRoleNames(),
            ],
        ]);
    }
}
