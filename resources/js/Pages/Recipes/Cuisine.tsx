import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

interface Cuisine {
    strArea: string;
}

interface Recipe {
    idMeal: string;
    strMeal: string;
    strMealThumb: string;
}

interface Props {
    cuisines: Cuisine[];
    recipes: Recipe[];
    selectedArea: string;
    error: string | null;
}

export default function Cuisine({
    cuisines,
    recipes,
    selectedArea,
    error,
}: Props) {
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const resultsRef = useRef<HTMLDivElement>(null);

    const popularAreas = [
        'Italian',
        'Chinese',
        'Indian',
        'Bangladeshi',
        'American',
        'Japanese',
        'Mexican',
        'Thai',
    ];

    const popularCuisines = popularAreas.filter((area) =>
        cuisines.some((cuisine) => cuisine.strArea === area)
    );

    const filteredCuisines = cuisines.filter((cuisine) =>
        cuisine.strArea
            .toLowerCase()
            .includes(searchTerm.trim().toLowerCase())
    );

    const handleCuisineChange = (area: string) => {
        router.get(
            route('recipes.cuisine'),
            { area },
            {
                preserveScroll: true,
                preserveState: true,
                replace: true,
                onStart: () => setLoading(true),
                onFinish: () => setLoading(false),
            }
        );
    };

    useEffect(() => {
        if (selectedArea && !loading) {
            resultsRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            });
        }
    }, [selectedArea, loading]);

    const cuisineButton = (area: string) => (
        <button
            key={area}
            type="button"
            disabled={loading}
            aria-pressed={selectedArea === area}
            onClick={() => handleCuisineChange(area)}
            style={{
                backgroundColor:
                    selectedArea === area
                        ? '#15803d'
                        : '#f3f4f6',
                color:
                    selectedArea === area
                        ? '#ffffff'
                        : '#374151',
            }}
            className="rounded-lg border border-gray-200 px-5 py-3 text-sm font-medium transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
        >
            {area}
        </button>
    );

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Cuisine Explorer
                </h2>
            }
        >
            <Head title="Cuisine Explorer" />

            <div className="min-h-screen bg-gray-50 py-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

                    {/* Navigation */}
                    <div className="mb-6 flex flex-wrap gap-4">
                        <Link
                            href={route('dashboard')}
                            className="text-sm font-medium text-green-700"
                        >
                            ← Back to Homepage
                        </Link>

                        <Link
                            href={route('recipes.index')}
                            className="text-sm font-medium text-green-700"
                        >
                            Recipe Search
                        </Link>
                    </div>

                    {/* Hero Section */}
                    <div
                        style={{
                            background:
                                'linear-gradient(135deg, #166534, #059669)',
                            color: '#ffffff',
                        }}
                        className="mb-8 rounded-2xl px-8 py-12 text-center shadow-sm"
                    >
                        <div className="mb-4 text-5xl">🌍</div>

                        <h1 className="mb-4 text-3xl font-bold sm:text-4xl">
                            Explore Cuisines Around the World
                        </h1>

                        <p className="mx-auto max-w-2xl text-lg">
                            Discover delicious dishes from different countries,
                            explore new flavours, and find your next favourite meal.
                        </p>
                    </div>

                    {/* Popular Cuisines */}
                    {popularCuisines.length > 0 && (
                        <div className="mb-6 rounded-xl bg-white p-6 shadow-sm">
                            <h2 className="mb-2 text-xl font-bold text-gray-900">
                                ⭐ Popular Cuisines
                            </h2>

                            <p className="mb-4 text-sm text-gray-500">
                                Start exploring with these popular choices.
                            </p>

                            <div className="flex flex-wrap gap-3">
                                {popularCuisines.map(cuisineButton)}
                            </div>
                        </div>
                    )}

                    {/* Search and Cuisine Selection */}
                    <div className="mb-8 rounded-xl bg-white p-6 shadow-sm">
                        <h2 className="mb-4 text-xl font-bold text-gray-900">
                            Browse All Cuisines
                        </h2>

                        <input
                            type="text"
                            aria-label="Search cuisines"
                            value={searchTerm}
                            onChange={(e) =>
                                setSearchTerm(e.target.value)
                            }
                            placeholder="Search cuisines, e.g. Italian..."
                            className="mb-5 w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-green-600 focus:outline-none"
                        />

                        <p className="mb-4 text-sm text-gray-500">
                            Showing {filteredCuisines.length} of{' '}
                            {cuisines.length} cuisines
                        </p>

                        <div className="max-h-72 overflow-y-auto">
                            <div className="flex flex-wrap gap-3">
                                {filteredCuisines.map((cuisine) =>
                                    cuisineButton(cuisine.strArea)
                                )}
                            </div>
                        </div>

                        {filteredCuisines.length === 0 && !error && (
                            <p className="py-6 text-center text-gray-500">
                                No matching cuisines found.
                            </p>
                        )}
                    </div>

                    {/* Recipe Results */}
                    <div ref={resultsRef} className="scroll-mt-6">

                        {/* Loading Indicator */}
                        {loading && (
                            <div
                                role="status"
                                className="mb-6 rounded-xl bg-white p-12 text-center shadow-sm"
                            >
                                <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-green-700" />

                                <p className="font-semibold text-gray-700">
                                    Finding delicious recipes...
                                </p>
                            </div>
                        )}

                        {/* Error Message */}
                        {!loading && error && (
                            <div
                                role="alert"
                                className="mb-6 rounded-lg bg-red-100 p-4 text-red-700"
                            >
                                {error}
                            </div>
                        )}

                        {/* Initial State */}
                        {!selectedArea && !loading && !error && (
                            <div className="rounded-xl bg-white p-12 text-center shadow-sm">
                                <div className="mb-4 text-5xl">🍽️</div>

                                <h2 className="mb-2 text-xl font-semibold text-gray-800">
                                    Ready to explore?
                                </h2>

                                <p className="text-gray-500">
                                    Select a cuisine above to discover its recipes.
                                </p>
                            </div>
                        )}

                        {/* Selected Cuisine Results */}
                        {selectedArea && !loading && (
                            <div className="rounded-xl bg-white p-6 shadow-sm">
                                <div className="mb-6">
                                    <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-green-700">
                                        Exploring Cuisine
                                    </p>

                                    <h2 className="text-3xl font-bold text-gray-900">
                                        {selectedArea} Recipes
                                    </h2>

                                    <p className="mt-2 text-gray-500">
                                        {recipes.length} recipes found
                                    </p>
                                </div>

                                {/* No Recipes Available */}
                                {recipes.length === 0 && !error && (
                                    <div className="rounded-xl bg-gray-50 p-10 text-center">
                                        <div className="mb-4 text-5xl">🍴</div>

                                        <h3 className="mb-3 text-xl font-semibold text-gray-800">
                                            No recipes available
                                        </h3>

                                        <p className="mx-auto max-w-xl text-gray-500">
                                            Our recipe provider currently has no
                                            recipes available for {selectedArea}{' '}
                                            cuisine. Please try another cuisine.
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                window.scrollTo({
                                                    top: 0,
                                                    behavior: 'smooth',
                                                })
                                            }
                                            style={{
                                                backgroundColor: '#15803d',
                                                color: '#ffffff',
                                            }}
                                            className="mt-5 rounded-lg px-5 py-3 font-medium"
                                        >
                                            Explore Other Cuisines
                                        </button>
                                    </div>
                                )}

                                {/* Clickable Recipe Cards */}
                                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                    {recipes.map((recipe) => (
                                        <Link
                                            key={recipe.idMeal}
                                            href={route('recipes.details', {
                                                id: recipe.idMeal,
                                            })}
                                            className="group block overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-green-600"
                                        >
                                            <img
                                                src={recipe.strMealThumb}
                                                alt={recipe.strMeal}
                                                loading="lazy"
                                                className="h-52 w-full object-cover"
                                            />

                                            <div className="p-5">
                                                <span className="mb-3 inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
                                                    {selectedArea} Cuisine
                                                </span>

                                                <h3 className="mb-4 text-lg font-bold text-gray-900 group-hover:text-green-700">
                                                    {recipe.strMeal}
                                                </h3>

                                                <span
                                                    style={{
                                                        backgroundColor: '#15803d',
                                                        color: '#ffffff',
                                                    }}
                                                    className="inline-block rounded-lg px-4 py-2 text-sm font-semibold"
                                                >
                                                    View Recipe Details →
                                                </span>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
