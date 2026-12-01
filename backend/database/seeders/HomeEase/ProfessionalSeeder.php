<?php

namespace Database\Seeders\HomeEase;

use App\Models\HomeEase\City;
use App\Models\HomeEase\Service;
use App\Models\HomeEase\ServiceCategory;
use App\Models\HomeEase\Professional;
use App\Models\HomeEase\ProfessionalService;
use App\Models\HomeEase\ProfessionalAvailability;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ProfessionalSeeder extends Seeder
{
    public function run(): void
    {
        DB::connection('homeease')->transaction(function () {

            $professionals = [
                [
                    'name' => 'Rahul Sharma',
                    'phone' => '+919800000001',
                    'email' => 'rahul@example.com',
                    'city' => 'kota',
                    'category' => 'home-cleaning',
                ],
                [
                    'name' => 'Amit Verma',
                    'phone' => '+919800000002',
                    'email' => 'amit@example.com',
                    'city' => 'kota',
                    'category' => 'plumbing',
                ],
                [
                    'name' => 'Vikas Meena',
                    'phone' => '+919800000003',
                    'email' => 'vikas@example.com',
                    'city' => 'jaipur',
                    'category' => 'electrician',
                ],
                [
                    'name' => 'Suresh Kumar',
                    'phone' => '+919800000004',
                    'email' => 'suresh@example.com',
                    'city' => 'jaipur',
                    'category' => 'ac-repair',
                ],
                [
                    'name' => 'Priya Sharma',
                    'phone' => '+919800000005',
                    'email' => 'priya@example.com',
                    'city' => 'delhi',
                    'category' => 'salon-at-home',
                ],
            ];

            foreach ($professionals as $data) {

                $city = City::where('slug', $data['city'])->firstOrFail();

                $professional = Professional::updateOrCreate(
                    ['phone' => $data['phone']],
                    [
                        'city_id' => $city->id,
                        'name' => $data['name'],
                        'email' => $data['email'],
                        'status' => 'active',
                        'is_available' => true,
                    ]
                );

                $category = ServiceCategory::where(
                    'slug',
                    $data['category']
                )->first();

                if ($category) {
                    $serviceIds = Service::where('category_id', $category->id)
                        ->where('is_active', true)
                        ->pluck('id');

                    foreach ($serviceIds as $serviceId) {
                        ProfessionalService::updateOrCreate(
                            [
                                'professional_id' => $professional->id,
                                'service_id' => $serviceId,
                            ],
                            [
                                'custom_price' => null,
                                'is_active' => true,
                            ]
                        );
                    }
                }

                // Monday to Saturday, 9 AM to 6 PM
                for ($day = 1; $day <= 6; $day++) {
                    ProfessionalAvailability::updateOrCreate(
                        [
                            'professional_id' => $professional->id,
                            'day_of_week' => $day,
                        ],
                        [
                            'start_time' => '09:00:00',
                            'end_time' => '18:00:00',
                            'is_available' => true,
                        ]
                    );
                }
            }
        });
    }
}
