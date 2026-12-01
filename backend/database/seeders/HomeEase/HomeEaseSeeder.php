<?php

namespace Database\Seeders\HomeEase;

use Illuminate\Database\Seeder;
use App\Models\HomeEase\City;
use App\Models\HomeEase\Service;
use App\Models\HomeEase\ServiceCategory;
use Illuminate\Support\Facades\DB;

class HomeEaseSeeder extends Seeder
{
    public function run(): void
    {
        DB::connection('homeease')->transaction(function () {

            // Cities
            $cities = [
                [
                    'name' => 'Kota',
                    'state' => 'Rajasthan',
                    'country' => 'India',
                    'slug' => 'kota',
                    'is_active' => true,
                ],
                [
                    'name' => 'Jaipur',
                    'state' => 'Rajasthan',
                    'country' => 'India',
                    'slug' => 'jaipur',
                    'is_active' => true,
                ],
                [
                    'name' => 'Delhi',
                    'state' => 'Delhi',
                    'country' => 'India',
                    'slug' => 'delhi',
                    'is_active' => true,
                ],
            ];

            foreach ($cities as $city) {
                City::updateOrCreate(
                    ['slug' => $city['slug']],
                    $city
                );
            }

            // Service categories
            $categories = [
                [
                    'name' => 'Home Cleaning',
                    'slug' => 'home-cleaning',
                    'description' => 'Professional home cleaning services.',
                    'icon' => 'house',
                    'sort_order' => 1,
                ],
                [
                    'name' => 'Plumbing',
                    'slug' => 'plumbing',
                    'description' => 'Plumbing repairs and installations.',
                    'icon' => 'wrench',
                    'sort_order' => 2,
                ],
                [
                    'name' => 'Electrician',
                    'slug' => 'electrician',
                    'description' => 'Electrical repairs and installations.',
                    'icon' => 'zap',
                    'sort_order' => 3,
                ],
                [
                    'name' => 'AC Repair',
                    'slug' => 'ac-repair',
                    'description' => 'AC servicing and repair.',
                    'icon' => 'wind',
                    'sort_order' => 4,
                ],
                [
                    'name' => 'Salon at Home',
                    'slug' => 'salon-at-home',
                    'description' => 'Salon and grooming services at home.',
                    'icon' => 'scissors',
                    'sort_order' => 5,
                ],
            ];

            foreach ($categories as $category) {
                ServiceCategory::updateOrCreate(
                    ['slug' => $category['slug']],
                    array_merge($category, ['is_active' => true])
                );
            }

            // Services
            $services = [
                [
                    'category' => 'home-cleaning',
                    'name' => 'Full Home Cleaning',
                    'slug' => 'full-home-cleaning',
                    'description' => 'Complete home deep cleaning service.',
                    'price' => 1499,
                    'duration_minutes' => 180,
                    'is_featured' => true,
                ],
                [
                    'category' => 'home-cleaning',
                    'name' => 'Bathroom Cleaning',
                    'slug' => 'bathroom-cleaning',
                    'description' => 'Deep cleaning and sanitization of bathrooms.',
                    'price' => 399,
                    'duration_minutes' => 60,
                    'is_featured' => true,
                ],
                [
                    'category' => 'plumbing',
                    'name' => 'Tap Repair',
                    'slug' => 'tap-repair',
                    'description' => 'Repair leaking or damaged taps.',
                    'price' => 199,
                    'duration_minutes' => 45,
                    'is_featured' => true,
                ],
                [
                    'category' => 'plumbing',
                    'name' => 'Wash Basin Installation',
                    'slug' => 'wash-basin-installation',
                    'description' => 'Professional wash basin installation.',
                    'price' => 499,
                    'duration_minutes' => 90,
                    'is_featured' => false,
                ],
                [
                    'category' => 'electrician',
                    'name' => 'Fan Installation',
                    'slug' => 'fan-installation',
                    'description' => 'Ceiling fan installation service.',
                    'price' => 249,
                    'duration_minutes' => 45,
                    'is_featured' => true,
                ],
                [
                    'category' => 'electrician',
                    'name' => 'Switchboard Repair',
                    'slug' => 'switchboard-repair',
                    'description' => 'Switchboard inspection and repair.',
                    'price' => 199,
                    'duration_minutes' => 45,
                    'is_featured' => false,
                ],
                [
                    'category' => 'ac-repair',
                    'name' => 'AC Service',
                    'slug' => 'ac-service',
                    'description' => 'Complete AC servicing and cleaning.',
                    'price' => 599,
                    'duration_minutes' => 60,
                    'is_featured' => true,
                ],
                [
                    'category' => 'ac-repair',
                    'name' => 'AC Gas Refill',
                    'slug' => 'ac-gas-refill',
                    'description' => 'AC gas refill and performance check.',
                    'price' => 1999,
                    'duration_minutes' => 90,
                    'is_featured' => false,
                ],
                [
                    'category' => 'salon-at-home',
                    'name' => 'Haircut for Men',
                    'slug' => 'mens-haircut',
                    'description' => 'Professional haircut at home.',
                    'price' => 299,
                    'duration_minutes' => 45,
                    'is_featured' => true,
                ],
                [
                    'category' => 'salon-at-home',
                    'name' => 'Facial',
                    'slug' => 'facial-service',
                    'description' => 'Facial treatment at home.',
                    'price' => 799,
                    'duration_minutes' => 60,
                    'is_featured' => false,
                ],
            ];

            foreach ($services as $service) {
                $category = ServiceCategory::where('slug', $service['category'])->firstOrFail();

                Service::updateOrCreate(
                    ['slug' => $service['slug']],
                    [
                        'category_id' => $category->id,
                        'name' => $service['name'],
                        'description' => $service['description'],
                        'price' => $service['price'],
                        'duration_minutes' => $service['duration_minutes'],
                        'is_active' => true,
                        'is_featured' => $service['is_featured'],
                    ]
                );
            }
        });
    }
}
