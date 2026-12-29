import { Link, usePage } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useState } from 'react';

type City = { label: string; latitude: number; longitude: number };
type Day = {
    day: string;
    window: string;
    rain: number;
    temperature: number;
    storm: boolean;
};
type Forecast = { days: Day[]; best: number | null };
const action = 'text-sm font-semibold text-green-700 hover:underline';

async function loadForecast(city: City, signal: AbortSignal) {
    const { latitude, longitude } = city;
    const options = { signal, timeout: 12000 };
    try {
        return await axios.get<Forecast>(route('weather.forecast'), {
            ...options,
            params: { latitude, longitude },
        });
    } catch (error) {
        if (
            !axios.isAxiosError(error) ||
            signal.aborted ||
            !(error.response?.status === 503 || error.code === 'ECONNABORTED')
        ) {
            throw error;
        }
    }

    // Use the same public provider if the server cannot retrieve the forecast.
    const query = new URLSearchParams({
        latitude: latitude.toFixed(3),
        longitude: longitude.toFixed(3),
        timezone: 'auto',
        forecast_days: '5',
        hourly: 'precipitation_probability,precipitation,apparent_temperature,wind_speed_10m,weather_code',
    });
    const response = await fetch(
        'https://api.open-meteo.com/v1/forecast?' + query,
        {
            signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
        },
    );
    if (!response.ok) throw new Error('Forecast unavailable');
    const { timezone, hourly } = await response.json();
    return axios.post<Forecast>(
        route('weather.recommend'),
        { timezone, hourly },
        options,
    );
}

function savedCity(key: string): City | null {
    try {
        const city = JSON.parse(localStorage.getItem(key) ?? 'null');
        return typeof city?.label === 'string' &&
            Number.isFinite(city.latitude) &&
            Number.isFinite(city.longitude)
            ? city
            : null;
    } catch {
        return null;
    }
}

function CitySearch({ choose }: { choose: (city: City) => void }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<City[]>([]);
    const [message, setMessage] = useState('');
    useEffect(() => {
        const q = query.trim();
        if (q.length < 2) return;
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const { data } = await axios.get<City[]>(
                    route('weather.cities'),
                    {
                        params: { q },
                        signal: controller.signal,
                        timeout: 12000,
                    },
                );
                if (!Array.isArray(data)) throw new Error();
                setResults(data);
                setMessage(
                    data.length
                        ? ''
                        : 'No cities found. Try a different spelling.',
                );
            } catch {
                if (!controller.signal.aborted)
                    setMessage(
                        'City search is unavailable. Please try again later.',
                    );
            }
        }, 400);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);
    return (
        <div className="mt-3 max-w-md">
            <input
                type="search"
                autoFocus
                aria-label="Search for a city"
                placeholder="Search for a city, e.g. Dhaka"
                maxLength={100}
                className="w-full rounded-lg border-gray-300 text-sm focus:border-green-700 focus:ring-green-700"
                value={query}
                onChange={(e) => {
                    setResults([]);
                    setMessage(
                        e.target.value.trim().length >= 2 ? 'Searching…' : '',
                    );
                    setQuery(e.target.value);
                }}
            />
            <p role="status" className="mt-1 text-sm text-gray-500">
                {message}
            </p>
            <ul className="divide-y divide-gray-100">
                {results.map((city) => (
                    <li key={city.latitude + ',' + city.longitude}>
                        <button
                            type="button"
                            className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-green-50 focus:bg-green-50"
                            onClick={() => choose(city)}
                        >
                            {city.label}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function suggestion(day: Day) {
    return day.day + ' · ' + day.window;
}

export default function ShoppingForecast({
    compact = false,
}: {
    compact?: boolean;
}) {
    const key = 'pantrypilot.city.' + usePage().props.auth.user.id;
    const [city, setCity] = useState(() => savedCity(key));
    const [editing, setEditing] = useState(false);
    const [forecast, setForecast] = useState<Forecast>();
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        if (!city) return;
        const controller = new AbortController();
        async function load(location: City) {
            setFailed(false);
            try {
                const { data } = await loadForecast(
                    location,
                    controller.signal,
                );
                if (!data.days?.length) throw new Error();
                setForecast(data);
            } catch {
                if (!controller.signal.aborted) {
                    setForecast(undefined);
                    setFailed(true);
                }
            }
        }
        load(city);
        const timer = setInterval(() => load(city), 15 * 60 * 1000);
        return () => {
            controller.abort();
            clearInterval(timer);
        };
    }, [city, attempt]);
    const best =
        forecast?.best != null ? forecast.days[forecast.best] : undefined;
    const credit = (
        <a
            className="text-xs text-gray-500 underline"
            href="https://open-meteo.com/"
            target="_blank"
            rel="noreferrer"
        >
            Open-Meteo
        </a>
    );
    if (compact)
        return best ? (
            <div className="mt-3 border-t border-slate-100 pt-3">
                <Link
                    className={action}
                    href={route('checklist.index') + '#shopping-forecast'}
                >
                    Shop {suggestion(best)} →
                </Link>
                <div className="text-xs text-slate-500">
                    {city?.label} · {credit}
                </div>
            </div>
        ) : null;

    return (
        <section
            id="shopping-forecast"
            className="scroll-mt-4 rounded-2xl bg-white p-5 shadow-sm sm:p-6"
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-gray-900">
                    Shopping forecast
                </h3>
                <button
                    type="button"
                    className={action}
                    onClick={() => setEditing(!editing)}
                >
                    {editing
                        ? 'Cancel'
                        : city
                          ? city.label + ' · Change'
                          : 'Choose city →'}
                </button>
            </div>
            {editing ? (
                <CitySearch
                    choose={(value) => {
                        setForecast(undefined);
                        setCity(value);
                        setEditing(false);
                        try {
                            localStorage.setItem(key, JSON.stringify(value));
                        } catch {
                            /* Keep the choice for this page if storage is blocked. */
                        }
                    }}
                />
            ) : !city ? (
                <p className="mt-1 text-sm text-gray-500">
                    Choose a city to compare shopping times over the next four
                    days.
                </p>
            ) : failed ? (
                <p role="alert" className="mt-3 text-sm">
                    Weather unavailable.{' '}
                    <button
                        className={action}
                        onClick={() => setAttempt((n) => n + 1)}
                    >
                        Retry
                    </button>
                </p>
            ) : !forecast ? (
                <p role="status" className="mt-3 text-sm text-gray-500">
                    Checking the forecast…
                </p>
            ) : (
                <>
                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {forecast.days.map((day) => (
                            <div
                                key={day.day}
                                className={
                                    'rounded-xl border p-3 text-sm ' +
                                    (day === best
                                        ? 'border-green-500 bg-green-50 text-green-900'
                                        : 'border-gray-100 bg-gray-50 text-gray-700')
                                }
                            >
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                    <strong>{day.day}</strong>
                                    {day === best && (
                                        <span className="rounded-full bg-green-700 px-2 py-0.5 text-xs font-medium text-white">
                                            Best pick
                                        </span>
                                    )}
                                </div>
                                {day.storm ? (
                                    <p className="mt-2 text-amber-800">
                                        Thunderstorms expected
                                    </p>
                                ) : (
                                    <>
                                        <p className="mt-1 font-medium tabular-nums">
                                            {day.window}
                                        </p>
                                        <p className="mt-1 text-xs">
                                            {day.temperature}°C · {day.rain}%
                                            precip.
                                        </p>
                                    </>
                                )}
                            </div>
                        ))}
                    </div>
                    <p className="mt-3 text-sm font-medium" aria-live="polite">
                        {best
                            ? 'Suggested trip: ' +
                              suggestion(best) +
                              (best.rain >= 30 ? ' — bring an umbrella.' : '')
                            : 'No favorable shopping window. Check again before heading out.'}
                    </p>
                </>
            )}
            {(city || editing) && (
                <div className="mt-2 text-xs text-gray-500">
                    {!editing && 'City local time · Feels-like temperature · '}
                    {credit}
                </div>
            )}
        </section>
    );
}
