<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Carbon\Carbon;

class CampaignSeeder extends Seeder
{
    public function run(): void
    {
        $organizations = DB::table('organizations')
            ->whereNull('deleted_at')
            ->get();

        $agents = DB::table('ai_agents')
            ->whereNull('deleted_at')
            ->get();

        $adminId = DB::table('users')
            ->where('email', 'admin@callforceai.com')
            ->value('id')
            ?? DB::table('users')->value('id');

        if ($organizations->isEmpty() || $agents->isEmpty()) {
            $this->command->error('Seed organizations and agents first.');
            return;
        }

        for ($i = 1; $i <= 5; $i++) {
            $campaignName = "Seeded Campaign {$i}";

            // Prevent duplicate campaigns if seeder is run again.
            if (DB::table('campaigns')
                ->where('name', $campaignName)
                ->exists()
            ) {
                continue;
            }

            $organization = $organizations->random();

            // Select an agent belonging to this organization.
            $agent = $agents
                ->where('organization_id', $organization->id)
                ->first();

            if (!$agent) {
                continue;
            }

            $isDraft = $i === 3;
            $totalContacts = 30;

            $startedAt = $isDraft
                ? null
                : Carbon::now()->subDays(rand(1, 30));

            $completedAt = $isDraft
                ? null
                : Carbon::parse($startedAt)->addMinutes(rand(10, 120));

            $campaignId = DB::table('campaigns')->insertGetId([
                'organization_id' => $organization->id,
                'ai_agent_id' => $agent->id,
                'name' => $campaignName,
                'outbound_number' => $agent->outbound_number
                    ?? $agent->phone_number,
                'status' => $isDraft ? 'draft' : 'completed',
                'original_file_name' => 'sample_contacts.csv',
                'file_path' => null,
                'total_contacts' => $totalContacts,
                'started_at' => $startedAt,
                'completed_at' => $completedAt,
                'created_by' => $adminId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $contacts = [];
            $usedPhones = [];

            for ($j = 1; $j <= $totalContacts; $j++) {
                // Generate a unique phone number within this campaign.
                do {
                    $phone = '+91' . rand(6000000000, 9999999999);
                } while (in_array($phone, $usedPhones));

                $usedPhones[] = $phone;

                $contactStatus = $isDraft
                    ? 'pending'
                    : fake()->randomElement([
                        'ended',
                        'ended',
                        'ended',
                        'declined',
                        'unanswered',
                        'failed',
                    ]);

                $duration = $contactStatus === 'ended'
                    ? rand(20, 600)
                    : 0;

                $contacts[] = [
                    'campaign_id' => $campaignId,
                    'phone_number' => $phone,
                    'name' => fake()->name(),
                    'context' => fake()->sentence(),
                    'custom_fields' => json_encode([
                        'source' => 'Seeder',
                        'contact_number' => $j,
                    ]),
                    'status' => $contactStatus,
                    'attempts' => $isDraft ? 0 : rand(1, 3),
                    'duration' => $duration,
                    'last_attempt_at' => $isDraft ? null : $completedAt,
                    'started_at' => $isDraft ? null : $startedAt,
                    'ended_at' => $isDraft ? null : $completedAt,
                    'failure_reason' => in_array(
                        $contactStatus,
                        ['failed', 'unanswered', 'declined']
                    ) ? 'Sample seeded outcome' : null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }

            DB::table('campaign_contacts')->insert($contacts);
        }

        $this->command->info('Sample campaigns seeded successfully.');
    }
}
