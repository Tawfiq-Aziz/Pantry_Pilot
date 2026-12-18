<?php

namespace App\Http\Controllers;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Inertia\Inertia;

class BarcodeLookupController extends Controller
{
    private const API_URL = 'https://world.openfoodfacts.org/api/v2/product/';

    private const FIELDS = 'code,product_name,product_name_en,generic_name,brands,quantity,categories,image_front_url,image_url';

    public function index()
    {
        return Inertia::render('Barcode/Index', [
            'barcode' => '',
            'product' => null,
            'error' => null,
        ]);
    }

    public function lookup(Request $request)
    {
        $request->merge([
            'barcode' => preg_replace('/[\s-]+/', '', (string) $request->input('barcode')),
        ]);

        $request->validate([
            'barcode' => ['required', 'regex:/^\d{8,14}$/'],
        ], [
            'barcode.required' => 'Please enter a barcode.',
            'barcode.regex' => 'A barcode must be 8 to 14 digits (EAN-8, UPC-A, EAN-13 or GTIN-14).',
        ]);

        $barcode = $request->input('barcode');
        $product = null;
        $error = null;

        try {
            $product = Cache::get("barcode:{$barcode}");

            if (! $product) {
                $response = Http::timeout(15)
                    ->withUserAgent('PantryPilot/1.0 (CSE471 student project)')
                    ->get(self::API_URL.$barcode.'.json', ['fields' => self::FIELDS]);

                if ($response->status() === 404 || ($response->successful() && $response->json('status') !== 1)) {
                    $error = 'No product found for this barcode in Open Food Facts.';
                } elseif ($response->successful()) {
                    $product = $this->format($barcode, $response->json('product') ?? []);
                    Cache::put("barcode:{$barcode}", $product, now()->addDay());
                } else {
                    $error = 'Unable to retrieve product information. Please try again.';
                }
            }
        } catch (ConnectionException $exception) {
            $error = 'Unable to connect to Open Food Facts. Please try again.';
        }

        return Inertia::render('Barcode/Index', [
            'barcode' => $barcode,
            'product' => $product,
            'error' => $error,
        ]);
    }

    private function format(string $barcode, array $data): array
    {
        $name = collect([$data['product_name'] ?? null, $data['product_name_en'] ?? null, $data['generic_name'] ?? null])
            ->map(fn ($value) => trim((string) $value))
            ->first(fn ($value) => $value !== '');

        $brands = collect(explode(',', (string) ($data['brands'] ?? '')))
            ->map(fn ($brand) => trim($brand))
            ->filter()
            ->unique()
            ->values()
            ->all();

        $categories = collect(explode(',', (string) ($data['categories'] ?? '')))
            ->map(fn ($category) => trim($category))
            ->filter(fn ($category) => $category !== '' && ! str_contains($category, ':'))
            ->take(5)
            ->values()
            ->all();

        return [
            'code' => $data['code'] ?? $barcode,
            'name' => $name,
            'brands' => $brands,
            'quantity' => ($data['quantity'] ?? '') !== '' ? $data['quantity'] : null,
            'categories' => $categories,
            'image' => ($data['image_front_url'] ?? null) ?: ($data['image_url'] ?? null),
            'url' => 'https://world.openfoodfacts.org/product/'.$barcode,
        ];
    }
}
