<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Organization;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrganizationController extends Controller
{
    // List organizations with search and filters
    public function index(Request $request)
    {
        $organizations = Organization::query()
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('company_name', 'like', "%{$search}%");
                });
            })
            ->when($request->status, function ($query, $status) {
                $query->where('status', $status);
            })

            // Filter by created date range
            ->when($request->date_from, function ($query, $dateFrom) {
                $query->whereDate('created_at', '>=', $dateFrom);
            })
            ->when($request->date_to, function ($query, $dateTo) {
                $query->whereDate('created_at', '<=', $dateTo);
            })

            // Filter by organization features
            ->when($request->has('sms_enabled'), function ($query) use ($request) {
                $query->where('sms_enabled', $request->boolean('sms_enabled'));
            })
            ->when($request->has('call_transfer_enabled'), function ($query) use ($request) {
                $query->where(
                    'call_transfer_enabled',
                    $request->boolean('call_transfer_enabled')
                );
            })
            ->when($request->has('caller_memory_enabled'), function ($query) use ($request) {
                $query->where(
                    'caller_memory_enabled',
                    $request->boolean('caller_memory_enabled')
                );
            })

            ->latest()
            ->paginate(10);

        return response()->json($organizations);
    }

    // Create organization
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:organizations,email',
            'phone' => 'nullable|string|max:20',
            'company_name' => 'nullable|string|max:255',
            'status' => 'nullable|in:active,inactive',
            'website' => 'nullable|url|max:255',
            'address' => 'nullable|string',
            'sms_enabled' => 'boolean',
            'call_transfer_enabled' => 'boolean',
            'caller_memory_enabled' => 'boolean',
        ]);

        $organization = Organization::create($validated);

        return response()->json([
            'message' => 'Organization created successfully.',
            'data' => $organization
        ], 201);
    }

    // Show one organization
    public function show(Organization $organization)
    {
        $organization->load([
            'aiAgents',
            'wallet.transactions' => function ($query) {
                $query->latest()->limit(10);
            },
        ]);

        return response()->json([
            'success' => true,
            'organization' => $organization,
        ]);
    }

    // Update organization
    public function update(Request $request, Organization $organization)
    {
        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => [
                'sometimes',
                'required',
                'email',
                Rule::unique('organizations', 'email')->ignore($organization->id),
            ],
            'phone' => 'nullable|string|max:20',
            'company_name' => 'nullable|string|max:255',
            'status' => 'sometimes|required|in:active,inactive',
            'website' => 'nullable|url|max:255',
            'address' => 'nullable|string',
            'sms_enabled' => 'sometimes|boolean',
            'call_transfer_enabled' => 'sometimes|boolean',
            'caller_memory_enabled' => 'sometimes|boolean',
        ]);

        $organization->update($validated);

        return response()->json([
            'message' => 'Organization updated successfully.',
            'data' => $organization
        ]);
    }

    // Soft delete organization
    public function destroy(Organization $organization)
    {
        $organization->delete();

        return response()->json([
            'message' => 'Organization deleted successfully.'
        ]);
    }

    // Activate or deactivate organization
    public function updateStatus(Request $request, Organization $organization)
    {
        $validated = $request->validate([
            'status' => 'required|in:active,inactive',
        ]);

        $organization->update($validated);

        return response()->json([
            'message' => 'Organization status updated successfully.',
            'data' => $organization
        ]);
    }

    public function export()
    {
        $organizations = Organization::latest()->get();

        $filename = 'organizations.csv';

        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => "attachment; filename=\"$filename\"",
        ];

        return response()->stream(function () use ($organizations) {
            $file = fopen('php://output', 'w');

            fputcsv($file, [
                'ID',
                'Name',
                'Email',
                'Phone',
                'Company',
                'Status',
                'Website',
                'Address'
            ]);

            foreach ($organizations as $org) {
                fputcsv($file, [
                    $org->id,
                    $org->name,
                    $org->email,
                    $org->phone,
                    $org->company_name,
                    $org->status,
                    $org->website,
                    $org->address
                ]);
            }

            fclose($file);
        }, 200, $headers);
    }


    public function bulkAction(Request $request)
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:organizations,id'],
            'action' => ['required', 'in:activate,deactivate,delete'],
        ]);

        $organizations = Organization::whereIn('id', $validated['ids']);

        switch ($validated['action']) {
            case 'activate':
                $count = $organizations->update(['status' => 'active']);
                break;

            case 'deactivate':
                $count = $organizations->update(['status' => 'inactive']);
                break;

            case 'delete':
                $count = $organizations->delete();
                break;
        }

        return response()->json([
            'message' => 'Bulk action completed successfully.',
            'updated_count' => $count,
        ]);
    }
}
