<?php

namespace App\Http\Controllers\Api\HomeEase;

use App\Http\Controllers\Controller;
use App\Models\HomeEase\City;
use App\Models\HomeEase\Service;
use App\Models\HomeEase\ServiceCategory;
use Illuminate\Http\Request;

class ServiceCatalogueController extends Controller
{
    // Get active cities
    public function cities()
    {
        $cities = City::where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'state', 'country', 'slug']);

        return response()->json([
            'success' => true,
            'data' => $cities,
        ]);
    }

    // Get active service categories
    public function categories()
    {
        $categories = ServiceCategory::where('is_active', true)
            ->withCount([
                'services' => function ($query) {
                    $query->where('is_active', true);
                }
            ])
            ->orderBy('sort_order')
            ->get([
                'id',
                'name',
                'slug',
                'description',
                'image',
                'icon',
            ]);

        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    // Get services, optionally filtered by category or search query
    public function services(Request $request)
    {
        $request->validate([
            'category_id' => ['nullable', 'integer', 'exists:homeease.service_categories,id'],
            'featured' => ['nullable', 'boolean'],
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $perPage = min((int) $request->input('per_page', 15), 100);

        $services = Service::with('category:id,name,slug,icon')
            ->where('is_active', true)
            ->when($request->category_id, function ($query, $categoryId) {
                $query->where('category_id', $categoryId);
            })
            ->when($request->boolean('featured'), function ($query) {
                $query->where('is_featured', true);
            })
            ->when($request->filled('search'), function ($query) use ($request) {
                $term = '%' . trim((string) $request->input('search')) . '%';
                $query->where(function ($subQuery) use ($term) {
                    $subQuery->where('name', 'like', $term)
                        ->orWhere('description', 'like', $term);
                });
            })
            ->latest()
            ->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $services,
        ]);
    }

    // Get individual service details
    public function showService($id)
    {
        $service = Service::with('category:id,name,slug,icon')
            ->where('is_active', true)
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $service,
        ]);
    }
}
