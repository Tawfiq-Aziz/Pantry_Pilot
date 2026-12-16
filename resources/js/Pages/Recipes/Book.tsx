import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';

interface SavedRecipe {
    id: number;
    user_id: number;
    meal_id: string;
    meal_name: string;
    meal_image: string | null;
    created_at: string;
    updated_at: string;
}

interface Props {
    savedRecipes: SavedRecipe[];
}

export default function Book({ savedRecipes = [] }: Props) {
    const [searchTerm, setSearchTerm] = useState('');
    const [removingId, setRemovingId] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    // Search recipes within the personal collection
    const filteredRecipes = savedRecipes.filter((recipe) =>
        recipe.meal_name
            .toLowerCase()
            .includes(searchTerm.trim().toLowerCase())
    );

    // Format the saved date
    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    };

    // Remove a saved recipe
    const removeRecipe = (recipe: SavedRecipe) => {
        if (removingId !== null) return;

        const confirmed = window.confirm(
            `Are you sure you want to remove "${recipe.meal_name}" from your Personal Recipe Book?`
        );

        if (!confirmed) return;

        setRemovingId(recipe.meal_id);
        setSuccessMessage('');
        setErrorMessage('');

        router.delete(
            route('recipes.book.destroy', {
                mealId: recipe.meal_id,
            }),
            {
                preserveScroll: true,
                preserveState: true,

                onSuccess: () => {
                    setSuccessMessage(
                        `"${recipe.meal_name}" has been removed from your Recipe Book.`
                    );
                },

                onError: () => {
                    setErrorMessage(
                        'Unable to remove the recipe. Please try again.'
                    );
                },

                onFinish: () => {
                    setRemovingId(null);
                },
            }
        );
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Personal Recipe Book
                </h2>
            }
        >
            <Head title="Personal Recipe Book" />

            <div className="py-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

                    {/* Welcome Banner */}
                    <div
                        style={{
                            background:
                                'linear-gradient(135deg, #14532d, #15803d, #22c55e)',
                            color: '#ffffff',
                        }}
                        className="mb-8 rounded-2xl p-8 shadow-lg md:p-10"
                    >
                        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-green-100">
                            Your Personal Collection
                        </p>

                        <h1 className="mb-4 text-3xl font-bold md:text-4xl">
                            📖 Personal Recipe Book
                        </h1>

                        <p className="mb-6 max-w-2xl leading-7 text-green-50">
                            Keep all your favourite recipes in one place.
                            Save delicious discoveries, revisit cooking
                            instructions and build your own personal cookbook.
                        </p>

                        <div className="flex flex-wrap gap-3">
                            <Link
                                href={route('dashboard')}
                                className="rounded-lg bg-white px-5 py-3 text-sm font-semibold text-green-800 shadow transition hover:bg-green-50"
                            >
                                ← Homepage
                            </Link>

                            <Link
                                href={route('recipes.index')}
                                className="rounded-lg border border-white px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                            >
                                🔍 Explore Recipes
                            </Link>

                            <Link
                                href={route('recipes.cuisine')}
                                className="rounded-lg border border-white px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                            >
                                🌍 Explore Cuisines
                            </Link>
                        </div>
                    </div>

                    {/* Collection Statistics */}
                    <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <div className="rounded-xl border border-green-100 bg-white p-6 shadow-sm">
                            <p className="mb-2 font-medium text-gray-500">
                                ❤️ Saved Recipes
                            </p>

                            <p className="text-4xl font-bold text-green-700">
                                {savedRecipes.length}
                            </p>

                            <p className="mt-2 text-sm text-gray-500">
                                Recipes in your personal collection
                            </p>
                        </div>

                        <div className="rounded-xl border border-green-100 bg-white p-6 shadow-sm">
                            <p className="mb-2 font-medium text-gray-500">
                                📚 Your Cookbook
                            </p>

                            <p className="text-2xl font-bold text-green-700">
                                Always yours
                            </p>

                            <p className="mt-2 text-sm text-gray-500">
                                Your saved recipes are linked to your account.
                            </p>
                        </div>
                    </div>

                    {/* Success Message */}
                    {successMessage && (
                        <div
                            role="status"
                            className="mb-6 rounded-lg border border-green-200 bg-green-100 p-4 text-green-800"
                        >
                            ✅ {successMessage}
                        </div>
                    )}

                    {/* Error Message */}
                    {errorMessage && (
                        <div
                            role="alert"
                            className="mb-6 rounded-lg border border-red-200 bg-red-100 p-4 text-red-700"
                        >
                            {errorMessage}
                        </div>
                    )}

                    {/* Search Section */}
                    {savedRecipes.length > 0 && (
                        <div className="mb-8 rounded-xl bg-white p-6 shadow-sm">
                            <label
                                htmlFor="recipe-search"
                                className="mb-3 block text-lg font-bold text-gray-800"
                            >
                                🔍 Search Your Recipe Book
                            </label>

                            <div className="flex flex-col gap-3 sm:flex-row">
                                <input
                                    id="recipe-search"
                                    type="text"
                                    value={searchTerm}
                                    onChange={(event) =>
                                        setSearchTerm(event.target.value)
                                    }
                                    placeholder="Search saved recipes..."
                                    className="w-full rounded-lg border-gray-300 px-4 py-3 focus:border-green-500 focus:ring-green-500"
                                />

                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchTerm('')}
                                        className="rounded-lg bg-gray-100 px-5 py-3 font-medium text-gray-700 hover:bg-gray-200"
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>

                            <p className="mt-3 text-sm text-gray-500">
                                Showing {filteredRecipes.length} of{' '}
                                {savedRecipes.length} saved recipes
                            </p>
                        </div>
                    )}

                    {/* Empty Recipe Book */}
                    {savedRecipes.length === 0 && (
                        <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
                            <div className="mb-5 text-6xl">
                                📖
                            </div>

                            <h2 className="mb-3 text-2xl font-bold text-gray-900">
                                Your Recipe Book is Empty
                            </h2>

                            <p className="mx-auto mb-7 max-w-lg leading-7 text-gray-500">
                                Start building your personal cookbook by
                                exploring recipes and clicking Save to Recipe
                                Book on any recipe details page.
                            </p>

                            <Link
                                href={route('recipes.index')}
                                style={{
                                    backgroundColor: '#15803d',
                                    color: '#ffffff',
                                }}
                                className="inline-block rounded-lg px-6 py-3 font-semibold transition hover:opacity-90"
                            >
                                Discover Recipes
                            </Link>

                            <div className="mt-4">
                                <Link
                                    href={route('recipes.random')}
                                    className="text-sm font-semibold text-green-700 hover:underline"
                                >
                                    🎲 Surprise Me
                                </Link>
                            </div>
                        </div>
                    )}

                    {/* No Matching Search Results */}
                    {savedRecipes.length > 0 &&
                        filteredRecipes.length === 0 && (
                            <div className="rounded-xl bg-white p-10 text-center shadow-sm">
                                <div className="mb-4 text-5xl">
                                    🔍
                                </div>

                                <h2 className="mb-2 text-xl font-bold text-gray-800">
                                    No Matching Recipes
                                </h2>

                                <p className="mb-5 text-gray-500">
                                    Try searching with a different recipe name.
                                </p>

                                <button
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                    className="rounded-lg bg-green-700 px-5 py-3 font-medium text-white hover:bg-green-800"
                                >
                                    Show All Saved Recipes
                                </button>
                            </div>
                        )}

                    {/* Saved Recipe Cards */}
                    {filteredRecipes.length > 0 && (
                        <>
                            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                                <h2 className="text-2xl font-bold text-gray-900">
                                    ❤️ My Saved Recipes
                                </h2>

                                <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-800">
                                    {filteredRecipes.length}{' '}
                                    {filteredRecipes.length === 1
                                        ? 'Recipe'
                                        : 'Recipes'}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {filteredRecipes.map((recipe) => (
                                    <div
                                        key={recipe.id}
                                        className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:shadow-lg"
                                    >
                                        {/* Recipe Image */}
                                        <Link
                                            href={route('recipes.details', {
                                                id: recipe.meal_id,
                                            })}
                                            className="relative block overflow-hidden"
                                        >
                                            {recipe.meal_image ? (
                                                <img
                                                    src={recipe.meal_image}
                                                    alt={recipe.meal_name}
                                                    loading="lazy"
                                                    className="h-56 w-full object-cover transition duration-300 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex h-56 items-center justify-center bg-green-50 text-6xl">
                                                    🍽️
                                                </div>
                                            )}

                                            <span className="absolute right-3 top-3 rounded-full bg-white px-3 py-2 text-xs font-bold text-green-700 shadow">
                                                ❤️ Saved
                                            </span>
                                        </Link>

                                        {/* Recipe Information */}
                                        <div className="flex flex-1 flex-col p-5">
                                            <Link
                                                href={route('recipes.details', {
                                                    id: recipe.meal_id,
                                                })}
                                                className="mb-3 text-xl font-bold text-gray-900 hover:text-green-700"
                                            >
                                                {recipe.meal_name}
                                            </Link>

                                            <p className="mb-5 text-sm text-gray-500">
                                                📅 Saved on{' '}
                                                {formatDate(recipe.created_at)}
                                            </p>

                                            <div className="mt-auto space-y-3">
                                                <Link
                                                    href={route(
                                                        'recipes.details',
                                                        {
                                                            id: recipe.meal_id,
                                                        }
                                                    )}
                                                    style={{
                                                        backgroundColor:
                                                            '#15803d',
                                                        color: '#ffffff',
                                                    }}
                                                    className="block w-full rounded-lg px-4 py-3 text-center font-semibold transition hover:opacity-90"
                                                >
                                                    View Recipe Details →
                                                </Link>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        removeRecipe(recipe)
                                                    }
                                                    disabled={
                                                        removingId !== null
                                                    }
                                                    className="w-full rounded-lg border border-red-200 bg-white px-4 py-3 font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {removingId === recipe.meal_id
                                                        ? 'Removing...'
                                                        : '🗑 Remove Recipe'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    {/* Bottom Information */}
                    <div className="mt-10 rounded-xl border border-green-200 bg-green-50 p-6">
                        <h3 className="mb-2 font-bold text-green-900">
                            💡 Keep Discovering New Recipes
                        </h3>

                        <p className="mb-4 text-sm leading-6 text-gray-600">
                            Explore different cuisines, discover random meals
                            and search for your favourite ingredients. Save
                            the recipes you love and build your own collection.
                        </p>

                        <Link
                            href={route('recipes.cuisine')}
                            className="font-semibold text-green-700 hover:underline"
                        >
                            Explore more cuisines →
                        </Link>
                    </div>

                </div>
            </div>
        </AuthenticatedLayout>
    );
}
