<?php

namespace Database\Seeders;

use App\Models\AiAgent;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CallTransactionSeeder extends Seeder
{
    public function run(): void
    {
        // Load agent and organization relationships once.
        $agents = AiAgent::query()
            ->get(['id', 'organization_id'])
            ->all();

        if (empty($agents)) {
            throw new \RuntimeException(
                'Seed organizations and AI agents before transactions.'
            );
        }

        $batch = [];
        $total = 20000;

        for ($i = 1; $i <= $total; $i++) {
            // Select an existing agent and its organization.
            $agent = $agents[array_rand($agents)];

            $status = fake()->randomElement([
                'completed',
                'completed',
                'completed',
                'failed',
                'unanswered',
                'declined',
            ]);

            $cost = fake()->randomFloat(4, 0.10, 5.00);
            $revenue = fake()->randomFloat(4, 0.50, 10.00);

            $startedAt = fake()->dateTimeBetween('-12 months', 'now');

            $endedAt = (clone $startedAt)->modify(
                '+' . fake()->numberBetween(1, 600) . ' seconds'
            );

            $batch[] = [
                'organization_id' => $agent->organization_id,
                'ai_agent_id' => $agent->id,
                'call_id' => (string) Str::uuid(),
                'duration' => $status === 'completed'
                    ? fake()->numberBetween(15, 600)
                    : 0,
                'platform_cost' => number_format($cost, 4, '.', ''),
                'organization_revenue' => number_format($revenue, 4, '.', ''),
                'profit' => number_format($revenue - $cost, 4, '.', ''),
                'status' => $status,
                'started_at' => $startedAt,
                'ended_at' => $endedAt,
                'created_at' => $startedAt,
                'updated_at' => $startedAt,
            ];

            // Insert every 1,000 records.
            if (count($batch) === 1000) {
                DB::table('call_transactions')->insert($batch);
                $batch = [];
            }
        }

        // Insert remaining records.
        if (!empty($batch)) {
            DB::table('call_transactions')->insert($batch);
        }

        $this->command->info('20,000 call transactions seeded successfully.');
    }
}
