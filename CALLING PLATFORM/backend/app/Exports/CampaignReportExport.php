<?php

namespace App\Exports;

use App\Models\CampaignContact;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class CampaignReportExport implements FromQuery, WithHeadings, WithMapping
{
    public function __construct(
        private int $campaignId
    ) {}

    // Fetch only contacts belonging to this campaign.
    public function query()
    {
        return CampaignContact::query()
            ->where('campaign_id', $this->campaignId)
            ->orderBy('id');
    }

    // Define report column headings.
    public function headings(): array
    {
        return [
            'Phone Number',
            'Name',
            'Context',
            'Custom Fields',
            'Status',
            'Attempts',
            'Duration (Seconds)',
            'Last Attempt At',
            'Started At',
            'Ended At',
            'Failure Reason',
        ];
    }

    // Map database fields to spreadsheet columns.
    public function map($contact): array
    {
        return [
            $contact->phone_number,
            $contact->name,
            $contact->context,
            $contact->custom_fields
                ? json_encode($contact->custom_fields)
                : '',
            $contact->status,
            $contact->attempts,
            $contact->duration,
            $contact->last_attempt_at,
            $contact->started_at,
            $contact->ended_at,
            $contact->failure_reason,
        ];
    }
}
