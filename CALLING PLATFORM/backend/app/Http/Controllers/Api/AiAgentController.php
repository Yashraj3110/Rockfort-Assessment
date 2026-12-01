<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AiAgent;
use Illuminate\Http\Request;

class AiAgentController extends Controller
{
    // List agents with filters
    public function index(Request $request)
    {
        $agents = AiAgent::with('organization')
            ->when($request->organization_id, function ($query, $id) {
                $query->where('organization_id', $id);
            })
            ->when($request->status, function ($query, $status) {
                $query->where('status', $status);
            })
            ->when($request->direction, function ($query, $direction) {
                $query->where('direction', $direction);
            })
            ->when($request->connection_type, function ($query, $type) {
                $query->where('connection_type', $type);
            })
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('phone_number', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate(10);

        return response()->json($agents);
    }

    // Create an agent
    public function store(Request $request)
    {
        $validated = $request->validate([
            'organization_id' => 'required|exists:organizations,id',
            'name' => 'required|string|max:255',
            'phone_number' => 'nullable|string|max:30',
            'direction' => 'required|in:inbound,outbound',
            'connection_type' => 'required|in:sip,web',
            'voice' => 'nullable|string|max:100',
            'status' => 'nullable|in:active,inactive',
            'description' => 'nullable|string',
            'languages' => 'nullable|array',
            'languages.*' => 'string|max:100',
            'call_transfer_enabled' => 'boolean',
            'call_transfer_number' => 'nullable|string|max:20',
            'outbound_number' => 'nullable|string|max:20',
        ]);

        $agent = AiAgent::create($validated);

        return response()->json([
            'message' => 'AI Agent created successfully.',
            'data' => $agent->load('organization'),
        ], 201);
    }

    // Show one agent
    public function show(AiAgent $aiAgent)
    {
        return response()->json([
            'data' => $aiAgent->load('organization'),
        ]);
    }

    // Update an agent
    public function update(Request $request, AiAgent $aiAgent)
    {
        $validated = $request->validate([
            'organization_id' => 'sometimes|required|exists:organizations,id',
            'name' => 'sometimes|required|string|max:255',
            'phone_number' => 'nullable|string|max:30',
            'direction' => 'sometimes|required|in:inbound,outbound',
            'connection_type' => 'sometimes|required|in:sip,web',
            'voice' => 'nullable|string|max:100',
            'status' => 'sometimes|required|in:active,inactive',
            'description' => 'nullable|string',
            'languages' => 'sometimes|nullable|array',
            'languages.*' => 'string|max:100',
            'call_transfer_enabled' => 'sometimes|boolean',
            'call_transfer_number' => 'nullable|string|max:20',
            'outbound_number' => 'nullable|string|max:20',
        ]);

        $aiAgent->update($validated);

        return response()->json([
            'message' => 'AI Agent updated successfully.',
            'data' => $aiAgent->load('organization'),
        ]);
    }

    // Delete an agent
    public function destroy(AiAgent $aiAgent)
    {
        $aiAgent->delete();

        return response()->json([
            'message' => 'AI Agent deleted successfully.',
        ]);
    }

    // Activate or deactivate an agent
    public function updateStatus(Request $request, AiAgent $aiAgent)
    {
        $validated = $request->validate([
            'status' => 'required|in:active,inactive',
        ]);

        $aiAgent->update($validated);

        return response()->json([
            'message' => 'AI Agent status updated successfully.',
            'data' => $aiAgent,
        ]);
    }

    public function export()
    {
        $agents = AiAgent::with('organization')->latest()->get();

        return response()->streamDownload(function () use ($agents) {
            $file = fopen('php://output', 'w');

            fputcsv($file, [
                'ID',
                'Organization',
                'Agent Name',
                'Phone Number',
                'Direction',
                'Connection Type',
                'Voice',
                'Language',
                'Status',
            ]);

            foreach ($agents as $agent) {
                fputcsv($file, [
                    $agent->id,
                    $agent->organization?->name,
                    $agent->name,
                    $agent->phone_number,
                    $agent->direction,
                    $agent->connection_type,
                    $agent->voice,
                    $agent->language,
                    $agent->status,
                ]);
            }

            fclose($file);
        }, 'ai-agents.csv', [
            'Content-Type' => 'text/csv',
        ]);
    }
}
