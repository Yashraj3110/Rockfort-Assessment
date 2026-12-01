<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Models\Organization;
use App\Models\AiAgent;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use App\Models\CampaignContact;
use App\Imports\CampaignContactsImport;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Maatwebsite\Excel\Facades\Excel;
use App\Jobs\ProcessCampaignContactJob;
use App\Exports\CampaignReportExport;

class CampaignController extends Controller
{

    public function index(Request $request)
    {
        $validated = $request->validate([
            'search' => 'nullable|string|max:255',
            'organization_id' => 'nullable|integer|exists:organizations,id',
            'ai_agent_id' => 'nullable|integer|exists:ai_agents,id',
            'status' => [
                'nullable',
                Rule::in([
                    'draft',
                    'queued',
                    'running',
                    'paused',
                    'stopped',
                    'completed',
                    'failed',
                ]),
            ],
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);

        $campaigns = Campaign::with([
            'organization:id,name',
            'agent:id,name,organization_id',
        ])
            ->withCount('contacts')
            ->when($request->filled('search'), function ($query) use ($request) {
                $query->where('name', 'like', '%' . $request->search . '%');
            })
            ->when($request->filled('organization_id'), function ($query) use ($request) {
                $query->where('organization_id', $request->organization_id);
            })
            ->when($request->filled('ai_agent_id'), function ($query) use ($request) {
                $query->where('ai_agent_id', $request->ai_agent_id);
            })
            ->when($request->filled('status'), function ($query) use ($request) {
                $query->where('status', $request->status);
            })
            ->when($request->filled('start_date'), function ($query) use ($request) {
                $query->whereDate('created_at', '>=', $request->start_date);
            })
            ->when($request->filled('end_date'), function ($query) use ($request) {
                $query->whereDate('created_at', '<=', $request->end_date);
            })
            ->latest()
            ->paginate($validated['per_page'] ?? 15);

        return response()->json([
            'success' => true,
            'campaigns' => $campaigns,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'organization_id' => [
                'required',
                Rule::exists('organizations', 'id')
                    ->where('status', 'active'),
            ],

            'ai_agent_id' => [
                'required',
                Rule::exists('ai_agents', 'id')
                    ->where('organization_id', $request->organization_id)
                    ->where('status', 'active'),
            ],

            'name' => 'required|string|max:255',

            'outbound_number' => [
                'required',
                'string',
                'regex:/^\+[1-9]\d{7,14}$/',
            ],
        ], [
            'ai_agent_id.exists' =>
            'The selected agent is not active or does not belong to this organization.',

            'outbound_number.regex' =>
            'The outbound number must be in E.164 format, e.g. +919876543210.',
        ]);

        $campaign = Campaign::create([
            'organization_id' => $validated['organization_id'],
            'ai_agent_id' => $validated['ai_agent_id'],
            'name' => $validated['name'],
            'outbound_number' => $validated['outbound_number'],
            'status' => Campaign::STATUS_DRAFT,
            'created_by' => $request->user()->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Campaign created successfully.',
            'campaign' => $campaign->load([
                'organization',
                'agent',
            ]),
        ], 201);
    }

    public function importContacts(Request $request, Campaign $campaign)
    {
        // Only draft campaigns can receive contacts.
        if ($campaign->status !== Campaign::STATUS_DRAFT) {
            return response()->json([
                'success' => false,
                'message' => 'Contacts can only be imported into draft campaigns.',
            ], 422);
        }

        // Validate the uploaded file.
        $request->validate([
            'file' => 'required|file|mimes:csv,txt,xlsx,xls|max:10240',
        ]);

        $file = $request->file('file');

        // Read spreadsheet rows using Laravel Excel.
        $sheets = Excel::toCollection(new CampaignContactsImport(), $file);
        $rows = $sheets->first() ?? collect();

        if ($rows->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => 'The uploaded file contains no contacts.',
            ], 422);
        }

        // Require the phone_number heading.
        if (!$rows->first()->has('phone_number')) {
            return response()->json([
                'success' => false,
                'message' => 'The file must contain a phone_number column.',
            ], 422);
        }

        // Enforce the campaign contact limit.
        if ($campaign->contacts()->count() + $rows->count() > 5000) {
            return response()->json([
                'success' => false,
                'message' => 'A campaign can contain a maximum of 5,000 contacts.',
            ], 422);
        }

        $contacts = [];
        $seenNumbers = [];
        $invalidRows = [];

        foreach ($rows as $index => $row) {
            $phone = trim((string) ($row['phone_number'] ?? ''));

            // Restore the country code prefix if Excel removed the plus sign.
            if (preg_match('/^91\d{10}$/', $phone)) {
                $phone = '+' . $phone;
            }

            // Validate E.164 phone number format.
            if (!preg_match('/^\+[1-9]\d{7,14}$/', $phone)) {
                $invalidRows[] = $index + 2;
                continue;
            }

            // Skip duplicates within this uploaded file.
            if (in_array($phone, $seenNumbers, true)) {
                continue;
            }

            $seenNumbers[] = $phone;

            // Preserve all non-standard columns as custom fields.
            $customFields = $row->except([
                'phone_number',
                'name',
                'context',
            ])->filter(fn($value) => $value !== null && $value !== '');

            $contacts[] = [
                'campaign_id' => $campaign->id,
                'phone_number' => $phone,
                'name' => $row['name'] ?? null,
                'context' => $row['context'] ?? null,
                'custom_fields' => $customFields->isEmpty()
                    ? null
                    : json_encode($customFields->all()),
                'status' => CampaignContact::STATUS_PENDING,
                'created_at' => now(),
                'updated_at' => now(),
            ];
        }

        if (!empty($invalidRows)) {
            return response()->json([
                'success' => false,
                'message' => 'Some phone numbers are invalid. Correct these rows and upload again.',
                'invalid_rows' => $invalidRows,
            ], 422);
        }

        if (empty($contacts)) {
            return response()->json([
                'success' => false,
                'message' => 'No valid contacts found in the uploaded file.',
            ], 422);
        }

        $phoneNumbers = array_column($contacts, 'phone_number');

        // Prevent numbers from appearing in another active campaign
        // belonging to the same organization.
        $conflicts = CampaignContact::whereIn('phone_number', $phoneNumbers)
            ->whereHas('campaign', function ($query) use ($campaign) {
                $query->where('organization_id', $campaign->organization_id)
                    ->whereIn('status', [
                        Campaign::STATUS_QUEUED,
                        Campaign::STATUS_RUNNING,
                        Campaign::STATUS_PAUSED,
                    ])
                    ->where('id', '!=', $campaign->id);
            })
            ->pluck('phone_number')
            ->unique()
            ->values();

        if ($conflicts->isNotEmpty()) {
            return response()->json([
                'success' => false,
                'message' => 'Some numbers already exist in another active campaign.',
                'conflicting_numbers' => $conflicts,
            ], 422);
        }

        // Skip contacts already imported into this campaign.
        $existingNumbers = $campaign->contacts()
            ->whereIn('phone_number', $phoneNumbers)
            ->pluck('phone_number')
            ->all();

        $contacts = array_values(array_filter(
            $contacts,
            fn($contact) => !in_array(
                $contact['phone_number'],
                $existingNumbers,
                true
            )
        ));

        if (empty($contacts)) {
            return response()->json([
                'success' => false,
                'message' => 'All contacts have already been imported.',
            ], 422);
        }

        DB::transaction(function () use ($campaign, $contacts, $file) {
            CampaignContact::insert($contacts);

            $campaign->update([
                'total_contacts' => $campaign->contacts()->count(),
                'original_file_name' => $file->getClientOriginalName(),
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Contacts imported successfully.',
            'imported_count' => count($contacts),
            'total_contacts' => $campaign->contacts()->count(),
        ]);
    }


    public function progress(Campaign $campaign)
    {
        $statuses = [
            'pending',
            'dialing',
            'in_progress',
            'ended',
            'declined',
            'unanswered',
            'failed',
            'cancelled',
        ];

        $counts = $campaign->contacts()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $progress = [];

        foreach ($statuses as $status) {
            $progress[$status] = (int) ($counts[$status] ?? 0);
        }

        $total = $campaign->contacts()->count();

        $processed = $total - $progress['pending'];

        return response()->json([
            'success' => true,
            'campaign' => [
                'id' => $campaign->id,
                'name' => $campaign->name,
                'status' => $campaign->status,
                'total_contacts' => $total,
                'processed_contacts' => $processed,
                'remaining_contacts' => $progress['pending'],
                'progress_percentage' => $total > 0
                    ? round(($processed / $total) * 100, 2)
                    : 0,
                'started_at' => $campaign->started_at,
                'completed_at' => $campaign->completed_at,
            ],
            'contact_counts' => $progress,
        ]);
    }


    public function contacts(Request $request, Campaign $campaign)
    {
        $contacts = $campaign->contacts()
            ->when($request->filled('status'), function ($query) use ($request) {
                $query->where('status', $request->status);
            })
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->search;

                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('phone_number', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate($request->integer('per_page', 15));

        return response()->json([
            'success' => true,
            'contacts' => $contacts,
        ]);
    }

    public function start(Campaign $campaign)
    {
        if ($campaign->status !== Campaign::STATUS_DRAFT) {
            return response()->json([
                'success' => false,
                'message' => 'Only draft campaigns can be started.',
            ], 422);
        }

        if (!$campaign->contacts()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Import contacts before starting the campaign.',
            ], 422);
        }

        // Check whether this agent already has another active campaign.
        $activeCampaign = Campaign::where('ai_agent_id', $campaign->ai_agent_id)
            ->whereIn('status', [
                Campaign::STATUS_QUEUED,
                Campaign::STATUS_RUNNING,
                Campaign::STATUS_PAUSED,
            ])
            ->where('id', '!=', $campaign->id)
            ->exists();

        if ($activeCampaign) {
            return response()->json([
                'success' => false,
                'message' => 'This agent already has an active campaign.',
            ], 422);
        }


        // Queue the campaign.
        $campaign->update([
            'status' => Campaign::STATUS_QUEUED,
        ]);

        // Dispatch the first background job.
        ProcessCampaignContactJob::dispatch($campaign->id);

        return response()->json([
            'success' => true,
            'message' => 'Campaign queued successfully.',
            'campaign' => $campaign->fresh(),
        ]);
    }


    public function pause(Campaign $campaign)
    {
        if (!in_array($campaign->status, [
            Campaign::STATUS_QUEUED,
            Campaign::STATUS_RUNNING,
        ])) {
            return response()->json([
                'success' => false,
                'message' => 'Only queued or running campaigns can be paused.',
            ], 422);
        }

        $campaign->update([
            'status' => Campaign::STATUS_PAUSED,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Campaign paused successfully.',
            'campaign' => $campaign->fresh(),
        ]);
    }


    public function resume(Campaign $campaign)
    {
        if ($campaign->status !== Campaign::STATUS_PAUSED) {
            return response()->json([
                'success' => false,
                'message' => 'Only paused campaigns can be resumed.',
            ], 422);
        }

        $campaign->update([
            'status' => Campaign::STATUS_QUEUED,
        ]);

        // Restart background processing.
        ProcessCampaignContactJob::dispatch($campaign->id);

        return response()->json([
            'success' => true,
            'message' => 'Campaign resumed successfully.',
            'campaign' => $campaign->fresh(),
        ]);
    }


    public function stop(Campaign $campaign)
    {
        if (!in_array($campaign->status, [
            Campaign::STATUS_QUEUED,
            Campaign::STATUS_RUNNING,
            Campaign::STATUS_PAUSED,
        ])) {
            return response()->json([
                'success' => false,
                'message' => 'This campaign cannot be stopped.',
            ], 422);
        }

        DB::transaction(function () use ($campaign) {
            // Cancel contacts that have not started dialing.
            $campaign->contacts()
                ->where('status', CampaignContact::STATUS_PENDING)
                ->update([
                    'status' => CampaignContact::STATUS_CANCELLED,
                    'updated_at' => now(),
                ]);

            $campaign->update([
                'status' => Campaign::STATUS_STOPPED,
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Campaign stopped successfully.',
            'campaign' => $campaign->fresh(),
        ]);
    }



    public function export(Request $request, Campaign $campaign)
    {
        $validated = $request->validate([
            'format' => 'required|in:csv,xlsx',
        ]);

        $format = $validated['format'];

        $fileName = 'campaign-' . $campaign->id . '-report.' . $format;

        return Excel::download(
            new CampaignReportExport($campaign->id),
            $fileName
        );
    }
}
