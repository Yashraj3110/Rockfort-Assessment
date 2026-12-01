<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\CallTransaction;

class CallTransactionController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'organization_id' => 'required|exists:organizations,id',
            'ai_agent_id' => 'required|exists:ai_agents,id',
            'call_id' => 'required|string|max:255|unique:call_transactions,call_id',
            'duration' => 'required|integer|min:0',
            'platform_cost' => 'required|numeric|min:0',
            'organization_revenue' => 'required|numeric|min:0',
            'status' => 'required|in:completed,failed,unanswered,declined',
            'started_at' => 'nullable|date',
            'ended_at' => 'nullable|date|after_or_equal:started_at',
        ]);

        $agentBelongsToOrganization = \App\Models\AiAgent::where(
            'id',
            $validated['ai_agent_id']
        )->where(
            'organization_id',
            $validated['organization_id']
        )->exists();

        if (!$agentBelongsToOrganization) {
            return response()->json([
                'message' => 'The selected agent does not belong to this organization.',
            ], 422);
        }

        $validated['profit'] = round(
            (float) $validated['organization_revenue'] -
                (float) $validated['platform_cost'],
            4
        );

        $transaction = CallTransaction::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Call transaction recorded successfully.',
            'transaction' => $transaction,
        ], 201);
    }
    public function index(Request $request)
    {
        $validated = $request->validate([
            'search' => 'nullable|string|max:255',
            'organization_id' => 'nullable|exists:organizations,id',
            'ai_agent_id' => 'nullable|exists:ai_agents,id',
            'status' => 'nullable|in:completed,failed,unanswered,declined',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date|after_or_equal:date_from',
            'profit_type' => 'nullable|in:profit,loss,break_even',
        ]);

        $transactions = CallTransaction::with([
            'organization:id,name',
            'aiAgent:id,name',
        ])
            ->when($request->search, function ($query, $search) {
                $query->where('call_id', 'like', "%{$search}%");
            })
            ->when($request->organization_id, function ($query, $id) {
                $query->where('organization_id', $id);
            })
            ->when($request->ai_agent_id, function ($query, $id) {
                $query->where('ai_agent_id', $id);
            })
            ->when($request->status, function ($query, $status) {
                $query->where('status', $status);
            })
            ->when($request->date_from, function ($query, $date) {
                $query->whereDate('created_at', '>=', $date);
            })
            ->when($request->date_to, function ($query, $date) {
                $query->whereDate('created_at', '<=', $date);
            })
            ->when($request->profit_type, function ($query, $type) {
                if ($type === 'profit') {
                    $query->where('profit', '>', 0);
                } elseif ($type === 'loss') {
                    $query->where('profit', '<', 0);
                } else {
                    $query->where('profit', '=', 0);
                }
            })
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return response()->json($transactions);
    }

    public function summary(Request $request)
    {
        $validated = $request->validate([
            'search' => 'nullable|string|max:255',
            'organization_id' => 'nullable|exists:organizations,id',
            'ai_agent_id' => 'nullable|exists:ai_agents,id',
            'status' => 'nullable|in:completed,failed,unanswered,declined',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date|after_or_equal:date_from',
            'profit_type' => 'nullable|in:profit,loss,break_even',
        ]);

        $query = CallTransaction::query()
            ->when($request->search, function ($query, $search) {
                $query->where('call_id', 'like', "%{$search}%");
            })
            ->when($request->organization_id, function ($query, $id) {
                $query->where('organization_id', $id);
            })
            ->when($request->ai_agent_id, function ($query, $id) {
                $query->where('ai_agent_id', $id);
            })
            ->when($request->status, function ($query, $status) {
                $query->where('status', $status);
            })
            ->when($request->date_from, function ($query, $date) {
                $query->whereDate('created_at', '>=', $date);
            })
            ->when($request->date_to, function ($query, $date) {
                $query->whereDate('created_at', '<=', $date);
            })
            ->when($request->profit_type, function ($query, $type) {
                if ($type === 'profit') {
                    $query->where('profit', '>', 0);
                } elseif ($type === 'loss') {
                    $query->where('profit', '<', 0);
                } else {
                    $query->where('profit', '=', 0);
                }
            });

        $summary = $query->selectRaw('
        COUNT(*) as total_calls,
        COALESCE(SUM(organization_revenue), 0) as total_revenue,
        COALESCE(SUM(platform_cost), 0) as total_cost,
        COALESCE(SUM(profit), 0) as net_profit,
        SUM(CASE WHEN profit < 0 THEN 1 ELSE 0 END) as loss_calls,
        SUM(CASE WHEN profit > 0 THEN 1 ELSE 0 END) as profitable_calls
    ')->first();

        return response()->json([
            'success' => true,
            'summary' => $summary,
        ]);
    }

    public function export(Request $request)
    {
        $validated = $request->validate([
            'search' => 'nullable|string|max:255',
            'organization_id' => 'nullable|exists:organizations,id',
            'ai_agent_id' => 'nullable|exists:ai_agents,id',
            'status' => 'nullable|in:completed,failed,unanswered,declined',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date|after_or_equal:date_from',
            'profit_type' => 'nullable|in:profit,loss,break_even',
        ]);

        $query = CallTransaction::with([
            'organization:id,name',
            'aiAgent:id,name',
        ])
            ->when(
                $request->search,
                fn($q, $v) =>
                $q->where('call_id', 'like', "%{$v}%")
            )
            ->when(
                $request->organization_id,
                fn($q, $v) =>
                $q->where('organization_id', $v)
            )
            ->when(
                $request->ai_agent_id,
                fn($q, $v) =>
                $q->where('ai_agent_id', $v)
            )
            ->when(
                $request->status,
                fn($q, $v) =>
                $q->where('status', $v)
            )
            ->when(
                $request->date_from,
                fn($q, $v) =>
                $q->whereDate('created_at', '>=', $v)
            )
            ->when(
                $request->date_to,
                fn($q, $v) =>
                $q->whereDate('created_at', '<=', $v)
            )
            ->when($request->profit_type, function ($q, $v) {
                if ($v === 'profit') {
                    $q->where('profit', '>', 0);
                } elseif ($v === 'loss') {
                    $q->where('profit', '<', 0);
                } else {
                    $q->where('profit', 0);
                }
            });

        return response()->streamDownload(function () use ($query) {
            $file = fopen('php://output', 'w');

            fputcsv($file, [
                'Call ID',
                'Organization',
                'AI Agent',
                'Duration (Seconds)',
                'Platform Cost',
                'Organization Revenue',
                'Profit / Loss',
                'Status',
                'Date',
            ]);

            $query->orderBy('id')->chunk(500, function ($transactions) use ($file) {
                foreach ($transactions as $item) {
                    fputcsv($file, [
                        $item->call_id,
                        $item->organization?->name,
                        $item->aiAgent?->name,
                        $item->duration,
                        $item->platform_cost,
                        $item->organization_revenue,
                        $item->profit,
                        $item->status,
                        $item->created_at,
                    ]);
                }
            });

            fclose($file);
        }, 'finance-transactions.csv', [
            'Content-Type' => 'text/csv',
        ]);
    }
    public function organizationSummary(Request $request)
    {
        $validated = $request->validate([
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date|after_or_equal:date_from',
        ]);

        $query = \Illuminate\Support\Facades\DB::table('call_transactions')
            ->join('organizations', 'organizations.id', '=', 'call_transactions.organization_id')
            ->select(
                'organizations.id',
                'organizations.name'
            )
            ->selectRaw('COUNT(call_transactions.id) as total_calls')
            ->selectRaw('SUM(call_transactions.organization_revenue) as total_revenue')
            ->selectRaw('SUM(call_transactions.platform_cost) as total_cost')
            ->selectRaw('SUM(call_transactions.profit) as net_profit')
            ->selectRaw("
            CASE
                WHEN SUM(call_transactions.organization_revenue) > 0
                THEN (SUM(call_transactions.profit) / SUM(call_transactions.organization_revenue)) * 100
                ELSE 0
            END as profit_margin
        ")
            ->groupBy('organizations.id', 'organizations.name');

        if (!empty($validated['date_from'])) {
            $query->whereDate('call_transactions.created_at', '>=', $validated['date_from']);
        }

        if (!empty($validated['date_to'])) {
            $query->whereDate('call_transactions.created_at', '<=', $validated['date_to']);
        }

        $organizations = $query
            ->orderByDesc('net_profit')
            ->paginate(15)
            ->withQueryString();

        return response()->json($organizations);
    }
}
