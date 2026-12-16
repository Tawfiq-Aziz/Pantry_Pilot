<?php

namespace App\Http\Controllers;

use App\Models\SavedRecipe;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Client\ConnectionException;
use Inertia\Inertia;

class RecipeController extends Controller
{
    // Feature 1: Recipe Search page
    public function index()
    {
        return Inertia::render('Recipes/Search', [
            'recipes' => [],
            'query' => '',
            'ingredient' => '',
            'error' => null,
        ]);
    }

    // Search recipes by name or ingredient
    public function search(Request $request)
    {
        $request->validate([
            'query' => 'nullable|string|max:100',
            'ingredient' => 'nullable|string|max:100',
        ]);

        $query = $request->input('query');
        $ingredient = $request->input('ingredient');

        $recipes = [];
        $error = null;

        if (!empty($query)) {
            $response = Http::timeout(15)->get(
                'https://www.themealdb.com/api/json/v1/1/search.php',
                ['s' => $query]
            );

            if ($response->successful()) {
                $recipes = $response->json()['meals'] ?? [];
            } else {
                $error = 'Unable to retrieve recipes. Please try again.';
            }
        } elseif (!empty($ingredient)) {
            $response = Http::timeout(15)->get(
                'https://www.themealdb.com/api/json/v1/1/filter.php',
                ['i' => $ingredient]
            );

            if ($response->successful()) {
                $recipes = $response->json()['meals'] ?? [];
            } else {
                $error = 'Unable to retrieve recipes. Please try again.';
            }
        } else {
            $error = 'Please enter a recipe name or ingredient.';
        }

        return Inertia::render('Recipes/Search', [
            'recipes' => $recipes,
            'query' => $query ?? '',
            'ingredient' => $ingredient ?? '',
            'error' => $error,
        ]);
    }

    // Feature 2: Random Recipe Inspiration
    public function random()
    {
        $response = Http::timeout(15)->get(
            'https://www.themealdb.com/api/json/v1/1/random.php'
        );

        $recipe = null;
        $error = null;

        if ($response->successful()) {
            $recipe = $response->json()['meals'][0] ?? null;
        } else {
            $error = 'Unable to retrieve a random recipe. Please try again.';
        }

        return Inertia::render('Recipes/Random', [
            'recipe' => $recipe,
            'error' => $error,
        ]);
    }

    // Retrieve full recipe details using recipe ID
    public function show(Request $request, string $id)
    {
        $recipe = null;
        $error = null;
        $isSaved = false;

        try {
            $response = Http::timeout(15)->get(
                'https://www.themealdb.com/api/json/v1/1/lookup.php',
                ['i' => $id]
            );

            if ($response->successful()) {
                $recipe = $response->json()['meals'][0] ?? null;

                if (!$recipe) {
                    $error = 'Recipe not found.';
                } else {
                    // Feature 4: Check if the user has saved this recipe
                    $isSaved = SavedRecipe::where(
                        'user_id',
                        $request->user()->id
                    )
                        ->where('meal_id', $recipe['idMeal'])
                        ->exists();
                }
            } else {
                $error = 'Unable to retrieve recipe details.';
            }
        } catch (ConnectionException $exception) {
            $error = 'Unable to connect to the recipe service. Please try again.';
        }

        return Inertia::render('Recipes/Details', [
            'recipe' => $recipe,
            'error' => $error,
            'isSaved' => $isSaved,
        ]);
    }

    // Feature 3: Cuisine Explorer
    public function cuisine(Request $request)
    {
        $request->validate([
            'area' => 'nullable|string|max:100',
        ]);

        $selectedArea = trim($request->input('area') ?? '');

        $cuisines = [];
        $recipes = [];
        $error = null;

        try {
            // Retrieve available cuisines
            $areaResponse = Http::timeout(15)->get(
                'https://www.themealdb.com/api/json/v1/1/list.php',
                ['a' => 'list']
            );

            if ($areaResponse->successful()) {
                $cuisines = $areaResponse->json()['meals'] ?? [];
            } else {
                $error = 'Unable to retrieve cuisines. Please try again.';
            }

            // Retrieve recipes for the selected cuisine
            if (!empty($selectedArea)) {

                // Find the selected cuisine in the API response
                $selectedCuisine = collect($cuisines)
                    ->firstWhere('strArea', $selectedArea);

                // Retrieve the corresponding country name
                $country = trim($selectedCuisine['strCountry'] ?? '');

                // Fallback mapping for verified country names
                $countryMapping = [
                    'Bangladeshi' => 'Bangladesh',
                    'Indian' => 'India',
                ];

                if (empty($country)) {
                    $country = $countryMapping[$selectedArea]
                        ?? $selectedArea;
                }

                // Retrieve recipes using the country name
                $recipeResponse = Http::timeout(15)->get(
                    'https://www.themealdb.com/api/json/v1/1/filter.php',
                    ['a' => $country]
                );

                if ($recipeResponse->successful()) {
                    $recipes = $recipeResponse->json()['meals'] ?? [];

                    // Fall back to cuisine name if country returns no recipes
                    if (empty($recipes) && $country !== $selectedArea) {
                        $fallbackResponse = Http::timeout(15)->get(
                            'https://www.themealdb.com/api/json/v1/1/filter.php',
                            ['a' => $selectedArea]
                        );

                        if ($fallbackResponse->successful()) {
                            $recipes = $fallbackResponse->json()['meals'] ?? [];
                        } else {
                            $error = 'Unable to retrieve recipes for this cuisine.';
                        }
                    }
                } else {
                    $error = 'Unable to retrieve recipes for this cuisine.';
                }
            }

        } catch (ConnectionException $exception) {
            $error = 'Unable to connect to the recipe service. Please try again.';
        }

        return Inertia::render('Recipes/Cuisine', [
            'cuisines' => $cuisines,
            'recipes' => $recipes,
            'selectedArea' => $selectedArea,
            'error' => $error,
        ]);
    }
}
