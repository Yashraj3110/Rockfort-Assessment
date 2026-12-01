<?php

namespace App\Jobs;

use App\Models\Campaign;
use App\Models\CampaignContact;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\Middleware\WithoutOverlapping;
use Illuminate\Queue\SerializesModels;

class ProcessCampaignContactJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;

    public $timeout = 120;

    public function __construct(public int $campaignId)
    {
        $this->onQueue('campaigns');
    }

    // Prevent two jobs belonging to the same organization
    // from processing contacts simultaneously.
    public function middleware(): array
    {
        $campaign = Campaign::find($this->campaignId);

        $organizationId = $campaign?->organization_id ?? $this->campaignId;

        return [
            (new WithoutOverlapping('campaign-org-' . $organizationId))
                ->releaseAfter(5)
                ->expireAfter(120),
        ];
    }

    public function handle(): void
    {
        $campaign = Campaign::find($this->campaignId);

        if (!$campaign || !in_array($campaign->status, [
            Campaign::STATUS_QUEUED,
            Campaign::STATUS_RUNNING,
        ])) {
            return;
        }

        // Mark the campaign as running.
        $campaign->update([
            'status' => Campaign::STATUS_RUNNING,
            'started_at' => $campaign->started_at ?? now(),
        ]);

        // Get the next pending contact.
        $contact = $campaign->contacts()
            ->where('status', CampaignContact::STATUS_PENDING)
            ->orderBy('id')
            ->first();

        // Complete campaign if no pending contacts remain.
        if (!$contact) {
            $campaign->update([
                'status' => Campaign::STATUS_COMPLETED,
                'completed_at' => now(),
            ]);

            return;
        }

        // Mark contact as dialing.
        $contact->update([
            'status' => CampaignContact::STATUS_DIALING,
            'attempts' => $contact->attempts + 1,
            'last_attempt_at' => now(),
            'started_at' => now(),
            'failure_reason' => null,
        ]);

        // Simulate a call connection delay.
        sleep(2);

        // Generate a fake call outcome.
        $outcome = [
            'answered',
            'answered',
            'declined',
            'unanswered',
            'failed',
        ][array_rand([
            'answered',
            'answered',
            'declined',
            'unanswered',
            'failed',
        ])];

        if ($outcome === 'answered') {
            $duration = random_int(15, 180);

            $contact->update([
                'status' => CampaignContact::STATUS_IN_PROGRESS,
            ]);

            // Simulate the conversation duration.
            sleep(2);

            $contact->update([
                'status' => CampaignContact::STATUS_ENDED,
                'duration' => $duration,
                'ended_at' => now(),
            ]);
        } else {
            $contact->update([
                'status' => $outcome,
                'duration' => 0,
                'ended_at' => now(),
                'failure_reason' => $outcome === 'failed'
                    ? 'Simulated dialer failure.'
                    : null,
            ]);
        }

        // Dispatch the next contact only if campaign is still active.
        $campaign->refresh();

        if (in_array($campaign->status, [
            Campaign::STATUS_QUEUED,
            Campaign::STATUS_RUNNING,
        ])) {
            self::dispatch($campaign->id);
        }
    }
}
