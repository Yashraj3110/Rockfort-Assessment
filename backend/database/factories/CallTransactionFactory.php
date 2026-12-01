<?php

namespace Database\Factories;

use App\Models\AiAgent;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<\App\Models\CallTransaction>
 */
class CallTransactionFactory extends Factory
{
    public function definition(): array
    {
        $agent = AiAgent::query()->inRandomOrder()->first();

        if (!$agent) {
            throw new \RuntimeException('Create AI agents before generating transactions.');
        }

        $cost = fake()->randomFloat(4, 0.10, 5.00);
        $revenue = fake()->randomFloat(4, 0.50, 10.00);

        $status = fake()->randomElement([
            'completed',
            'completed',
            'completed',
            'failed',
            'unanswered',
            'declined',
        ]);

        $startedAt = fake()->dateTimeBetween('-12 months', 'now');
        $endedAt = (clone $startedAt)->modify('+' . fake()->numberBetween(1, 600) . ' seconds');

        return [
            'organization_id' => $agent->organization_id,
            'ai_agent_id' => $agent->id,
            'call_id' => (string) Str::uuid(),
            'duration' => $status === 'completed'
                ? fake()->numberBetween(15, 600)
                : 0,
            'platform_cost' => $cost,
            'organization_revenue' => $revenue,
            'profit' => round($revenue - $cost, 4),
            'status' => $status,
            'started_at' => $startedAt,
            'ended_at' => $endedAt,
        ];
    }
}
