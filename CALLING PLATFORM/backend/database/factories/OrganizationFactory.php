<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class OrganizationFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->company(),
            'email' => fake()->unique()->companyEmail(),
            'phone' => fake()->numerify('9#########'),
            'company_name' => fake()->company(),
            'status' => 'active',
            'website' => fake()->url(),
            'address' => fake()->address(),
            'sms_enabled' => fake()->boolean(),
            'call_transfer_enabled' => fake()->boolean(),
            'caller_memory_enabled' => fake()->boolean(),
        ];
    }
}
