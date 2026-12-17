<?php

namespace App\Services;

use UnexpectedValueException;

class ShoppingForecast
{
    public function recommend(array $forecast): array
    {
        $hourly = $forecast['hourly'] ?? [];
        if (! isset($forecast['timezone']) || empty($hourly['time'])) {
            throw new UnexpectedValueException;
        }
        $now = now($forecast['timezone']);
        $days = [];
        foreach ($hourly['time'] as $i => $time) {
            $date = substr($time, 0, 10);
            $hour = (int) substr($time, 11, 2);
            if ($hour < 8 || $hour > 18 || $hour % 2 || $time < $now->format('Y-m-d\TH:i')) {
                continue;
            }

            // Hourly precipitation totals and probabilities describe the preceding hour.
            $values = [
                $hourly['precipitation_probability'][$i + 1] ?? null, $hourly['precipitation_probability'][$i + 2] ?? null,
                $hourly['precipitation'][$i + 1] ?? null, $hourly['precipitation'][$i + 2] ?? null,
                $hourly['apparent_temperature'][$i] ?? null, $hourly['apparent_temperature'][$i + 1] ?? null,
                $hourly['wind_speed_10m'][$i] ?? null, $hourly['wind_speed_10m'][$i + 1] ?? null,
                $hourly['weather_code'][$i] ?? null, $hourly['weather_code'][$i + 1] ?? null,
            ];
            if (count(array_filter($values, 'is_numeric')) !== count($values)) {
                continue;
            }
            [$p1,$p2,$mm1,$mm2,$t1,$t2,$w1,$w2,$code1,$code2] = $values;
            $rain = max($p1, $p2);
            $mm = $mm1 + $mm2;
            $temperature = round(($t1 + $t2) / 2);
            $wind = max($w1, $w2);
            $storm = max($code1, $code2) >= 95;
            // Penalties capped at 40, 25, 20 and 15 points respectively.
            $score = $storm ? -1 : round(100 - 0.4 * $rain - min(25, 5 * $mm)
                - min(20, max(0, abs($temperature - 22) - 4) * 2) - min(15, $wind / 3));
            if (isset($days[$date]) && $days[$date]['score'] >= $score) {
                continue;
            }
            $day = $date === $now->toDateString() ? 'Today' : $now->copy()->setDateFrom($date)->format('l');
            $window = sprintf('%02d:00–%02d:00', $hour, $hour + 2);
            $days[$date] = compact('day', 'window', 'rain', 'temperature', 'storm', 'score');
        }
        if (! $days) {
            throw new UnexpectedValueException;
        }
        $days = array_slice(array_values($days), 0, 4);
        $scores = array_column($days, 'score');
        // Prefer the earlier trip when conditions are nearly identical.
        $threshold = max(50, max($scores) - 5);
        $best = array_key_first(array_filter($scores, fn ($score) => $score >= $threshold));

        return compact('days','best');
    }
}
