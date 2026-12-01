<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Organization;
use App\Models\AiAgent;
use App\Models\CallTransaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class DashboardController extends Controller
{

    public function summary(Request $request)
    {
        // Validate dashboard date filters.
        $validated = $request->validate([
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ]);

        // Use the current month when no start date is selected.
        $startDate = Carbon::parse(
            $validated['start_date'] ?? now()->startOfMonth()
        )->startOfDay();

        // Use today when no end date is selected.
        $endDate = Carbon::parse(
            $validated['end_date'] ?? now()
        )->endOfDay();

        // Count active organizations.
        $activeOrganizations = Organization::where(
            'status',
            'active'
        )->count();

        // Count inactive organizations.
        $inactiveOrganizations = Organization::where(
            'status',
            'inactive'
        )->count();

        // Count active AI agents.
        $activeAgents = AiAgent::where(
            'status',
            'active'
        )->count();

        // Get calls and financial totals for selected period.
        $finance = CallTransaction::whereBetween('created_at', [
            $startDate,
            $endDate,
        ])
            ->selectRaw('
            COUNT(*) as total_calls,
            COALESCE(SUM(organization_revenue), 0) as total_revenue,
            COALESCE(SUM(platform_cost), 0) as total_cost,
            COALESCE(SUM(profit), 0) as net_profit
        ')
            ->first();

        return response()->json([
            'success' => true,
            'summary' => [
                'active_organizations' => $activeOrganizations,
                'inactive_organizations' => $inactiveOrganizations,
                'active_agents' => $activeAgents,
                'calls_this_month' => $finance->total_calls,
                'revenue_this_month' => $finance->total_revenue,
                'cost_this_month' => $finance->total_cost,
                'profit_this_month' => $finance->net_profit,
            ],
        ]);
    }



    public function monthlyFinance(Request $request)
    {
        // Validate date filters.
        $validated = $request->validate([
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ]);

        // Default to the current month.
        $startDate = Carbon::parse(
            $validated['start_date'] ?? now()->startOfMonth()
        )->startOfDay();

        $endDate = Carbon::parse(
            $validated['end_date'] ?? now()
        )->endOfDay();

        // Get monthly revenue and platform cost for selected dates.
        $results = DB::table('call_transactions')
            ->whereBetween('created_at', [$startDate, $endDate])
            ->selectRaw("
            DATE_FORMAT(created_at, '%Y-%m') as month_key,
            COALESCE(SUM(organization_revenue), 0) as revenue,
            COALESCE(SUM(platform_cost), 0) as cost
        ")
            ->groupBy('month_key')
            ->orderBy('month_key')
            ->get()
            ->keyBy('month_key');

        // Generate chart data for every month in the selected range.
        $chart = collect();

        $currentMonth = $startDate->copy()->startOfMonth();
        $lastMonth = $endDate->copy()->startOfMonth();

        while ($currentMonth <= $lastMonth) {
            $monthKey = $currentMonth->format('Y-m');

            $chart->push([
                'month' => $currentMonth->format('M Y'),
                'revenue' => (float) ($results[$monthKey]->revenue ?? 0),
                'cost' => (float) ($results[$monthKey]->cost ?? 0),
            ]);

            $currentMonth->addMonth();
        }

        return response()->json([
            'success' => true,
            'chart' => $chart,
        ]);
    }




    public function recentTransactions(Request $request)
    {
        // Validate date filters.
        $validated = $request->validate([
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ]);

        // Default to the current month.
        $startDate = Carbon::parse(
            $validated['start_date'] ?? now()->startOfMonth()
        )->startOfDay();

        $endDate = Carbon::parse(
            $validated['end_date'] ?? now()
        )->endOfDay();

        // Fetch latest 10 transactions in the selected period.
        $transactions = CallTransaction::with([
            'organization:id,name',
            'aiAgent:id,name',
        ])
            ->whereBetween('created_at', [$startDate, $endDate])
            ->latest()
            ->take(10)
            ->get([
                'id',
                'organization_id',
                'ai_agent_id',
                'call_id',
                'duration',
                'platform_cost',
                'organization_revenue',
                'profit',
                'status',
                'started_at',
                'created_at',
            ]);

        return response()->json([
            'success' => true,
            'transactions' => $transactions,
        ]);
    }
}
