import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';

interface Recipe {
    idMeal: string;
    strMeal: string;
    strMealThumb: string;
    strCategory: string;
    strArea: string;
    strInstructions: string;
    strYoutube: string | null;
    [key: string]: string | null;
}

interface Ingredient {
    name: string;
    measure: string;
}

interface Props {
    recipe: Recipe | null;
    error: string | null;
}

export default function Details({ recipe, error }: Props) {
    const ingredients: Ingredient[] = [];

    if (recipe) {
        for (let i = 1; i <= 20; i++) {
            const ingredient = recipe[`strIngredient${i}`];
            const measure = recipe[`strMeasure${i}`];

            if (ingredient && ingredient.trim()) {
                ingredients.push({
                    name: ingredient.trim(),
                    measure: measure?.trim() || '',
                });
            }
        }
    }

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Recipe Details
                </h2>
            }
        >
            <Head title={recipe?.strMeal || 'Recipe Details'} />

            <div className="py-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

                    {/* Navigation */}
                    <div className="mb-6 flex flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={() => window.history.back()}
                            className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-300"
                        >
                            ← Go Back
                        </button>

                        <Link
                            href={route('dashboard')}
                            className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-100"
                        >
                            Homepage
                        </Link>

                        {/* Use an existing route on main */}
                        <Link
                            href={route('recipes.index')}
                            style={{
                                backgroundColor: '#15803d',
                                color: '#ffffff',
                            }}
                            className="rounded-lg px-4 py-2 text-sm font-medium"
                        >
                            Explore Recipes
                        </Link>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="mb-6 rounded-lg bg-red-100 p-4 text-red-700">
                            {error}
                        </div>
                    )}

                    {!recipe && !error && (
                        <div className="rounded-xl bg-white p-8 text-center shadow-sm">
                            Recipe not found.
                        </div>
                    )}

                    {recipe && (
                        <>
                            {/* Recipe Overview */}
                            <div className="mb-6 overflow-hidden rounded-xl bg-white shadow-sm">
                                <div className="grid grid-cols-1 md:grid-cols-2">

                                    <img
                                        src={recipe.strMealThumb}
                                        alt={recipe.strMeal}
                                        className="h-80 w-full object-cover md:h-full"
                                    />

                                    <div className="p-8">
                                        <h1 className="mb-4 text-3xl font-bold text-gray-900">
                                            {recipe.strMeal}
                                        </h1>

                                        <div className="mb-6 flex flex-wrap gap-3">
                                            {recipe.strCategory && (
                                                <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-medium text-green-800">
                                                    🍽️ {recipe.strCategory}
                                                </span>
                                            )}

                                            {recipe.strArea && (
                                                <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-medium text-blue-800">
                                                    🌍 {recipe.strArea}
                                                </span>
                                            )}
                                        </div>

                                        <p className="mb-6 text-gray-600">
                                            Discover the ingredients and cooking
                                            instructions for this delicious recipe.
                                        </p>

                                        <p className="mb-6 font-medium text-gray-700">
                                            {ingredients.length} ingredients required
                                        </p>

                                        {recipe.strYoutube?.startsWith(
                                            'https://www.youtube.com/'
                                        ) && (
                                            <a
                                                href={recipe.strYoutube}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                style={{
                                                    backgroundColor: '#dc2626',
                                                    color: '#ffffff',
                                                }}
                                                className="inline-block rounded-lg px-5 py-3 font-medium"
                                            >
                                                ▶ Watch Cooking Video
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Ingredients and Instructions */}
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

                                {/* Ingredients */}
                                <div className="rounded-xl bg-white p-6 shadow-sm">
                                    <h2 className="mb-5 text-2xl font-bold text-gray-900">
                                        🥕 Ingredients
                                    </h2>

                                    <p className="mb-4 text-sm text-gray-500">
                                        Tick each ingredient as you prepare it.
                                    </p>

                                    <div className="space-y-3">
                                        {ingredients.map((ingredient, index) => (
                                            <label
                                                key={`${recipe.idMeal}-${index}`}
                                                className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 p-3"
                                            >
                                                <input
                                                    type="checkbox"
                                                    className="h-5 w-5 rounded border-gray-300 text-green-600"
                                                />

                                                <div>
                                                    <p className="font-medium text-gray-800">
                                                        {ingredient.name}
                                                    </p>

                                                    <p className="text-sm text-gray-500">
                                                        {ingredient.measure}
                                                    </p>
                                                </div>
                                            </label>
                                        ))}
                                    </div>
                                </div>

                                {/* Cooking Instructions */}
                                <div className="rounded-xl bg-white p-6 shadow-sm lg:col-span-2">
                                    <h2 className="mb-5 text-2xl font-bold text-gray-900">
                                        👨‍🍳 Cooking Instructions
                                    </h2>

                                    <div className="whitespace-pre-line leading-8 text-gray-700">
                                        {recipe.strInstructions ||
                                            'No cooking instructions available.'}
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                </div>
            </div>
        </AuthenticatedLayout>
    );
}
