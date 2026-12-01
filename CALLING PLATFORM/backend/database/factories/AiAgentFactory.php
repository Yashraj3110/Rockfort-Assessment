<?php

namespace Database\Factories;

use App\Models\Organization;
use Illuminate\Database\Eloquent\Factories\Factory;

class AiAgentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'organization_id' => Organization::query()
                ->inRandomOrder()
                ->value('id') ?? Organization::factory(),

            'name' => fake()->firstName() . ' AI Agent',

            'phone_number' => '+91' . fake()->unique()->numerify('##########'),

            'direction' => fake()->randomElement([
                'inbound',
                'outbound',
            ]),

            'connection_type' => fake()->randomElement([
                'sip',
                'web',
            ]),

            'voice' => fake()->randomElement([
                'male',
                'female',
            ]),

            'languages' => ['English', 'Hindi'],

            'status' => fake()->randomElement([
                'active',
                'inactive',
            ]),

            'description' => fake()->sentence(),

            'call_transfer_enabled' => fake()->boolean(),

            'call_transfer_number' => fake()->optional()->numerify('+91##########'),

            'outbound_number' => '+91' . fake()->numerify('##########'),
        ];
    }
}
