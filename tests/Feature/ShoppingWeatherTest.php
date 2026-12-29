<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ShoppingWeatherTest extends TestCase
{
    use RefreshDatabase;

    public function test_access_validation_and_city_results(): void
    {
        $this->getJson('/checklist/weather/cities?q=Dhaka')->assertUnauthorized();
        $this->postJson('/checklist/weather/recommend')->assertUnauthorized();
        $this->actingAs(User::factory()->create());
        $this->postJson('/checklist/weather/recommend', ['timezone' => 'unknown'])->assertUnprocessable();
        $this->getJson('/checklist/weather/forecast?latitude=99&longitude=0')->assertUnprocessable();
        Http::fake(['*' => Http::response(['results' => [['name' => 'Dhaka', 'country' => 'Bangladesh', 'latitude' => 23, 'longitude' => 90]]])]);
        $this->getJson('/checklist/weather/cities?q=Dhaka')->assertJsonPath('0.label', 'Dhaka, Bangladesh');
    }

    public function test_local_hours_rain_storms_and_cached_forecasts(): void
    {
        $this->actingAs(User::factory()->create());
        $this->travelTo(now('Asia/Dhaka')->setDate(2026, 12, 17)->setTime(9, 30));
        $hourly = [];
        for ($i = 0; $i < 48; $i++) {
            $hourly['time'][] = sprintf('2026-12-%02dT%02d:00', 17 + intdiv($i, 24), $i % 24);
            $hourly['precipitation_probability'][] = $i >= 11 && $i <= 12 ? 60 : 0;
            $hourly['precipitation'][] = 0;
            $hourly['weather_code'][] = $i >= 14 && $i < 24 ? 95 : 0;
            $hourly['apparent_temperature'][] = 22;
            $hourly['wind_speed_10m'][] = 0;
        }
        Http::fake(['*' => Http::response(['timezone' => 'Asia/Dhaka', 'hourly' => $hourly])]);
        $url = '/checklist/weather/forecast?latitude=23&longitude=90';
        $this->postJson('/checklist/weather/recommend', ['timezone' => 'Asia/Dhaka', 'hourly' => $hourly])
            ->assertOk()->assertJsonPath('days.0.window', '12:00–14:00')->assertJsonPath('best', 0);
        Http::assertNothingSent();
        $this->getJson($url)->assertOk()->assertJsonPath('days.0.day', 'Today')
            ->assertJsonPath('days.0.window', '12:00–14:00')->assertJsonPath('best', 0);
        $this->travel(3)->hours();
        $this->getJson($url)->assertJsonPath('days.0.storm', true)->assertJsonPath('best', 1);
        Http::assertSentCount(2);
        $this->getJson($url)->assertOk();
        Http::assertSentCount(2);
    }

    public function test_outage_returns_a_retryable_error(): void
    {
        $this->actingAs(User::factory()->create());
        Http::fake(['*' => Http::response([], 503)]);
        $this->getJson('/checklist/weather/forecast?latitude=23&longitude=90')->assertStatus(503);
    }
}
