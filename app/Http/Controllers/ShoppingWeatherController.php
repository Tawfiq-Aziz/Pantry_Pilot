<?php

namespace App\Http\Controllers;

use App\Services\ShoppingForecast;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use UnexpectedValueException;

class ShoppingWeatherController extends Controller
{
    	#Fetches and caches API data.
    private function load(string $url, array $params, int $seconds): array # api url, query params, cache seconds
    {
        $key = 'shopping-weather:'.hash('sha256', $url.json_encode($params));

        return Cache::remember($key, $seconds, function () use ($url, $params) {
            $data = Http::acceptJson()->connectTimeout(5)->timeout(10)->get($url, $params)->throw()->json();
            if (! is_array($data) || isset($data['error'])) {
                throw new UnexpectedValueException;
            }

            return $data;
        });
    }

    public function cities(Request $request)
    {
        $query = $request->validate(['q' => 'required|string|min:2|max:100'])['q'];

        try {
            $data = $this->load('https://geocoding-api.open-meteo.com/v1/search', [
                'name' => mb_strtolower($query), 'count' => 5,
            ], 86400);
        } catch (ConnectionException|RequestException|UnexpectedValueException) {
            return response()->json(['message' => 'City search unavailable.'], 503);
        }

        return response()->json(collect($data['results'] ?? [])->map(fn ($city) => [
            'label' => implode(', ', array_unique(array_filter([$city['name'], $city['admin1'] ?? null, $city['country'] ?? null]))),
            'latitude' => $city['latitude'],
            'longitude' => $city['longitude'],
        ]));
    }

    public function forecast(Request $request, ShoppingForecast $planner)
    {
        $coordinates = $request->validate([
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
        ]);

        try {
            $data = $this->load('https://api.open-meteo.com/v1/forecast', [
                'latitude' => round($coordinates['latitude'], 3),
                'longitude' => round($coordinates['longitude'], 3),
                'timezone' => 'auto',
                'forecast_days' => 5,
                'hourly' => 'precipitation_probability,precipitation,apparent_temperature,wind_speed_10m,weather_code',
            ], 3600);

            return response()->json($planner->recommend($data));
        } catch (ConnectionException|RequestException|UnexpectedValueException $error) {
            Log::warning('Shopping forecast failed', [
                'type' => $error::class,
                'upstream_status' => $error instanceof RequestException ? $error->response->status() : null,
            ]);
            return response()->json(['message' => 'Forecast unavailable.'], 503);
        }
    }

    // Score the browser's forecast for this request only. Never cache user-supplied data.
    public function recommend(Request $request, ShoppingForecast $planner)
    {
        $rules = [
            'timezone' => 'required|timezone',
            'hourly.time' => 'required|array|list|max:125',
            'hourly.time.*' => 'required|date_format:Y-m-d\TH:i',
        ];
        foreach (['precipitation_probability', 'precipitation', 'apparent_temperature', 'wind_speed_10m', 'weather_code'] as $field) {
            $rules["hourly.$field"] = 'required|array|list|max:125';
            $rules["hourly.$field.*"] = 'nullable|numeric|between:-1000,10000';
        }

        try {
            return response()->json($planner->recommend($request->validate($rules)));
        } catch (UnexpectedValueException) {
            return response()->json(['message' => 'No usable forecast windows.'], 422);
        }
    }
}
