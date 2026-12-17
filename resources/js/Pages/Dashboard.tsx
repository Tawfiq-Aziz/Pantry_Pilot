import ShoppingForecast from '@/Components/ShoppingForecast';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useState } from 'react';
import type { GroceryItem } from './Checklist/Index';
import { today } from './Checklist/Purchases';
import type { PantryItem } from './Pantry/Index';
import type { Recipe } from './Recipes/Random';

const card = 'rounded-xl border border-slate-200 bg-white';
const button =
    'inline-flex items-center justify-center rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white transition hover:bg-green-800';
const textLink = 'font-semibold text-green-700 hover:underline';

// Read the same authenticated Inertia props as the full pages without navigating.
function usePanel<T>(url: string, component: string, fields: string) {
    const { version } = usePage();
    const [data, setData] = useState<T>();
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        axios
            .get<{ component: string; props: T }>(url, {
                signal: controller.signal,
                timeout: 20000,
                headers: {
                    Accept: 'text/html, application/xhtml+xml',
                    'X-Inertia': 'true',
                    'X-Inertia-Version': version ?? '',
                    'X-Inertia-Partial-Component': component,
                    'X-Inertia-Partial-Data': fields,
                },
            })
            .then(({ data }) => {
                if (data.component !== component)
                    throw new Error('Unexpected page');
                setData(data.props);
            })
            .catch(() => {
                if (!controller.signal.aborted) setFailed(true);
            });
        return () => controller.abort();
    }, [url, component, fields, attempt, version]);
    function retry() {
        setData(undefined);
        setFailed(false);
        setAttempt((n) => n + 1);
    }
    return {
        data,
        retry,
        status: failed ? (
            <button className={textLink} onClick={retry}>
                Unable to load. Try again
            </button>
        ) : (
            <span role="status" className="text-slate-500">
                Loading…
            </span>
        ),
    };
}

function RecipeSearch() {
    const [ingredient, setIngredient] = useState(false);
    return (
        <section className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-[#005332] to-[#003c26] px-5 py-8 text-white sm:p-10 lg:p-12">
            <img
                src="/kitchen.png"
                alt=""
                className="absolute inset-y-0 right-2 -z-10 h-full w-[38%] object-contain opacity-20 mix-blend-screen sm:opacity-95"
            />
            <div className="sm:w-[60%]">
                <h2 className="mb-6 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-6xl">
                    What’s cooking?
                </h2>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        const term = String(
                            new FormData(e.currentTarget).get('term'),
                        ).trim();
                        if (term)
                            router.get(route('recipes.search'), {
                                [ingredient ? 'ingredient' : 'query']: term,
                            });
                    }}
                >
                    <div className="flex items-center rounded-xl bg-white p-1.5 text-slate-600 focus-within:ring-2 focus-within:ring-green-300">
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            className="ml-2 hidden h-6 w-6 shrink-0 sm:block"
                        >
                            <circle cx="10" cy="10" r="7" />
                            <path d="m15 15 7 7" />
                        </svg>
                        <input
                            name="term"
                            type="search"
                            maxLength={100}
                            required
                            aria-label={
                                ingredient
                                    ? 'Search by ingredient'
                                    : 'Search by recipe name'
                            }
                            placeholder={
                                ingredient
                                    ? 'Enter an ingredient'
                                    : 'Search by recipe name'
                            }
                            className="min-w-0 flex-1 border-none bg-transparent px-2 text-sm focus:ring-0 lg:px-4 lg:text-lg"
                        />
                        <button className={button}>Search</button>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <Link
                            href={route('recipes.random')}
                            className="underline underline-offset-4"
                        >
                            Surprise me
                        </Link>
                        <label className="flex cursor-pointer items-center gap-2">
                            <input
                                type="checkbox"
                                checked={ingredient}
                                onChange={(e) =>
                                    setIngredient(e.target.checked)
                                }
                                className="rounded text-green-700 focus:ring-green-300"
                            />
                            Search by ingredient
                        </label>
                    </div>
                </form>
            </div>
        </section>
    );
}

function Inspiration({ hour }: { hour: number }) {
    const { data, status, retry } = usePanel<{ recipe: Recipe | null }>(
        route('recipes.random'),
        'Recipes/Random',
        'recipe',
    );
    const recipe = data?.recipe;
    return (
        <section
            className={
                card +
                ' relative isolate flex min-h-64 items-center overflow-hidden lg:col-span-2'
            }
        >
            {recipe && (
                <div className="absolute inset-y-0 right-0 -z-10 w-1/2">
                    <img
                        className="h-full w-full object-cover"
                        src={recipe.strMealThumb}
                        alt=""
                        onError={(e) => (e.currentTarget.hidden = true)}
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-white via-white/10 to-transparent" />
                </div>
            )}
            <div className="w-[65%] bg-gradient-to-r from-white via-white to-transparent p-5 sm:p-8">
                <p className="mb-4 text-sm font-bold uppercase tracking-wide text-green-700">
                    {hour < 11
                        ? 'Morning inspiration'
                        : hour < 16
                          ? 'Lunch inspiration'
                          : hour < 22
                            ? 'Tonight’s dinner'
                            : 'Late-night inspiration'}
                </p>
                {recipe ? (
                    <>
                        <h2 className="break-words text-2xl font-extrabold tracking-tight sm:text-3xl">
                            {recipe.strMeal}
                        </h2>
                        <p className="my-4 text-slate-600">
                            {[recipe.strArea, recipe.strCategory]
                                .filter(Boolean)
                                .join(' · ')}
                        </p>
                        <Link
                            className={button}
                            href={route('recipes.details', recipe.idMeal)}
                        >
                            View recipe
                        </Link>
                    </>
                ) : data ? (
                    <button onClick={retry}>Try loading another recipe</button>
                ) : (
                    status
                )}
                {recipe && (
                    <button
                        className={textLink + ' mt-3 block text-sm'}
                        onClick={retry}
                    >
                        Another random recipe →
                    </button>
                )}
            </div>
        </section>
    );
}

const money = (n: number) => '$' + n.toFixed(2);
function Groceries() {
    const { data, status } = usePanel<{
        items: GroceryItem[];
        available_budget: number | null;
        monthSpent: number;
    }>(
        route('checklist.index', { month: today() }),
        'Checklist/Index',
        'items,available_budget,monthSpent',
    );
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(false);
    const [changes, setChanges] = useState<Record<number, boolean>>({});
    const total =
        (data?.items.reduce(
            (sum, i) => sum + Math.round((i.estimated_cost ?? 0) * 100),
            0,
        ) ?? 0) / 100;
    const limit = data?.available_budget;
    async function toggle(item: GroceryItem) {
        setBusy(true);
        setError(false);
        try {
            const response = await axios.patch<{ item: GroceryItem }>(
                route('checklist.toggle', item.id),
            );
            setChanges((prev) => ({
                ...prev,
                [item.id]: response.data.item.is_completed,
            }));
        } catch {
            setError(true);
        } finally {
            setBusy(false);
        }
    }
    return (
        <section className={card + ' min-w-0 p-5 sm:p-6'}>
            <h2 className="mb-2 text-2xl font-extrabold">
                <Link
                    className="hover:text-green-700"
                    href={route('checklist.index')}
                >
                    Groceries
                </Link>
            </h2>
            {!data ? (
                status
            ) : (
                <>
                    <p className="text-slate-600">
                        <strong className="text-slate-900">
                            {money(total)}
                        </strong>{' '}
                        {limit == null
                            ? 'estimated'
                            : 'of ' + money(limit) + ' planned'}
                    </p>
                    {limit != null && (
                        <>
                            <div className="my-3 h-3 overflow-hidden rounded-full bg-slate-100">
                                <div
                                    className={
                                        'h-full rounded-full ' +
                                        (total > limit
                                            ? 'bg-red-600'
                                            : 'bg-green-700')
                                    }
                                    style={{
                                        width:
                                            (limit
                                                ? Math.min(
                                                      100,
                                                      (total / limit) * 100,
                                                  )
                                                : total
                                                  ? 100
                                                  : 0) + '%',
                                    }}
                                />
                            </div>
                            {total > limit && (
                                <p className="text-sm text-red-700">
                                    {money(total - limit)} over budget
                                </p>
                            )}
                        </>
                    )}
                    <div className="mt-3 divide-y divide-slate-100">
                        {data.items.slice(0, 3).map((item) => {
                            const done = changes[item.id] ?? item.is_completed;
                            return (
                                <label
                                    key={item.id}
                                    className="flex cursor-pointer items-center gap-3 py-2"
                                >
                                    <input
                                        className="h-5 w-5 rounded border-slate-400 text-green-700 focus:ring-green-600"
                                        type="checkbox"
                                        checked={done}
                                        disabled={busy}
                                        onChange={() => toggle(item)}
                                    />
                                    <span
                                        className={
                                            'truncate ' +
                                            (done
                                                ? 'text-slate-500 line-through'
                                                : '')
                                        }
                                    >
                                        {item.name}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                    {error && (
                        <p role="alert">Couldn’t update the list. Try again.</p>
                    )}
                    <Link
                        className={textLink + ' mt-2 inline-block text-sm'}
                        href={route('checklist.index')}
                    >
                        {data.items.length
                            ? 'Open list'
                            : 'Start a grocery list'}{' '}
                        →
                    </Link>
                    <Link
                        className="mt-3 flex justify-between gap-2 border-t border-slate-100 pt-3 text-sm text-slate-600 hover:underline"
                        href={route('checklist.reports', { date: today() })}
                    >
                        This month{' '}
                        <strong className="text-green-700">
                            {money(data.monthSpent / 100)} spent →
                        </strong>
                    </Link>
                    {data.items.some(
                        (item) => !(changes[item.id] ?? item.is_completed),
                    ) && <ShoppingForecast compact />}
                </>
            )}
        </section>
    );
}

function IngredientImage({ name }: { name: string }) {
    const [failed, setFailed] = useState(false);
    const ingredient = name
        .trim()
        .replace(/^fresh\s+/i, '')
        .toLowerCase();
    return failed ? (
        <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-green-50 font-semibold text-green-800"
        >
            {name[0]?.toUpperCase()}
        </span>
    ) : (
        <img
            className="h-10 w-10 shrink-0 object-contain"
            loading="lazy"
            alt=""
            src={
                'https://www.themealdb.com/images/ingredients/' +
                encodeURIComponent(ingredient) +
                '-small.png'
            }
            onError={() => setFailed(true)}
        />
    );
}

function UseSoon() {
    const { data, status } = usePanel<{ items: PantryItem[] }>(
        route('pantry.index', { expiry: 'expiring_soon' }),
        'Pantry/Index',
        'items',
    );
    const items = data?.items
        .filter((item) => Number(item.quantity) > 0)
        .slice(0, 3);
    return (
        <section className={card + ' p-4 sm:p-6'}>
            <div className="mb-4 flex flex-wrap justify-between gap-2">
                <div>
                    <h2 className="text-2xl font-extrabold">Use soon</h2>
                    <p className="text-sm text-slate-600">
                        Ingredients expiring in the next three days.
                    </p>
                </div>
                <Link
                    href={route('pantry.index', { expiry: 'expiring_soon' })}
                    className={textLink}
                >
                    View pantry →
                </Link>
            </div>
            {!items ? (
                status
            ) : !items.length ? (
                <p>No ingredients expiring soon.</p>
            ) : (
                <table className="w-full table-fixed text-left text-sm sm:text-base">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                        <tr>
                            <th className="w-[44%] rounded-l-lg p-2">
                                Ingredient
                            </th>
                            <th className="w-1/4">Quantity</th>
                            <th className="rounded-r-lg">Expiry</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {items.map((item) => {
                            const days = item.days_left;
                            return (
                                <tr key={item.id}>
                                    <td className="py-2 pr-2">
                                        <Link
                                            title="Find recipes with this ingredient"
                                            className="flex flex-wrap items-center gap-2 font-semibold hover:text-green-700 sm:flex-nowrap sm:gap-4"
                                            href={route('recipes.search', {
                                                ingredient: item.name,
                                            })}
                                        >
                                            <IngredientImage name={item.name} />
                                            <span className="min-w-0 break-words">
                                                {item.name}
                                            </span>
                                        </Link>
                                    </td>
                                    <td className="break-words pr-2">
                                        {Number(item.quantity)} {item.unit}
                                    </td>
                                    <td>
                                        <span
                                            className={
                                                'inline-block rounded-md px-1 py-1 text-xs sm:px-3 sm:text-sm ' +
                                                (days === 0
                                                    ? 'bg-red-100 text-red-800'
                                                    : days === 1
                                                      ? 'bg-amber-100 text-amber-900'
                                                      : 'bg-green-100 text-green-900')
                                            }
                                        >
                                            {days === 0
                                                ? 'Today'
                                                : days === 1
                                                  ? 'Tomorrow'
                                                  : 'In ' + days + ' days'}
                                        </span>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            )}
        </section>
    );
}

export default function Dashboard() {
    const { auth } = usePage().props;
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const interval = setInterval(() => setNow(new Date()), 60000);
        return () => clearInterval(interval);
    }, []);
    const hour = now.getHours();
    return (
        <AuthenticatedLayout>
            <Head title="Home" />
            <div className="min-h-screen bg-[#f6f8fb] text-[#101c3d]">
                <div className="mx-auto max-w-[1400px] space-y-5 px-4 py-7 sm:space-y-6 sm:px-6 lg:px-8 lg:py-10">
                    <header>
                        <h1 className="break-words text-3xl font-extrabold tracking-tight sm:text-4xl">
                            Good{' '}
                            {hour < 12
                                ? 'morning'
                                : hour < 18
                                  ? 'afternoon'
                                  : 'evening'}
                            , {auth.user.name}
                        </h1>
                        <p className="mt-1 text-lg text-slate-600">
                            {now.toLocaleDateString('en-US', {
                                weekday: 'long',
                                month: 'long',
                                day: 'numeric',
                            })}
                        </p>
                    </header>
                    <RecipeSearch />
                    <div className="grid gap-5 sm:gap-6 lg:grid-cols-3">
                        <Inspiration hour={hour} />
                        <Groceries />
                    </div>
                    <UseSoon key={now.toDateString()} />
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
