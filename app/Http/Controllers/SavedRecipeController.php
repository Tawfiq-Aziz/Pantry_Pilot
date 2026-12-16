<?php

namespace App\Http\Controllers;

use App\Models\SavedRecipe;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Client\ConnectionException;
use Inertia\Inertia;

class SavedRecipeController extends Controller
{
    // Display the logged-in user's saved recipes
    public function index(Request $request)
    {
        $savedRecipes = SavedRecipe::where(
            'user_id',
            $request->user()->id
        )
            ->latest()
            ->get();

        return Inertia::render('Recipes/Book', [
            'savedRecipes' => $savedRecipes,
        ]);
    }

    // Save a recipe to the personal recipe book
    public function store(Request $request)
    {
        $validated = $request->validate([
            'meal_id' => 'required|string|max:50|regex:/^[0-9]+$/',
        ]);

        $userId = $request->user()->id;
        $mealId = $validated['meal_id'];

        // Check whether the recipe is already saved
        $existingRecipe = SavedRecipe::where('user_id', $userId)
            ->where('meal_id', $mealId)
            ->first();

        if ($existingRecipe) {
            return back()->with(
                'success',
                'This recipe is already in your recipe book.'
            );
        }

        try {
            // Retrieve the original recipe information
            $response = Http::timeout(15)->get(
                'https://www.themealdb.com/api/json/v1/1/lookup.php',
                ['i' => $mealId]
            );

            if (!$response->successful()) {
                return back()->withErrors([
                    'meal_id' => 'Unable to retrieve the recipe. Please try again.',
                ]);
            }

            $recipe = $response->json()['meals'][0] ?? null;

            if (!$recipe || empty($recipe['strMeal'])) {
                return back()->withErrors([
                    'meal_id' => 'Recipe not found.',
                ]);
            }

            // Save the recipe and prevent duplicate records
            SavedRecipe::firstOrCreate(
                [
                    'user_id' => $userId,
                    'meal_id' => $mealId,
                ],
                [
                    'meal_name' => $recipe['strMeal'],
                    'meal_image' => $recipe['strMealThumb'] ?? null,
                ]
            );

            return back()->with(
                'success',
                'Recipe saved to your Personal Recipe Book!'
            );

        } catch (ConnectionException $exception) {
            return back()->withErrors([
                'meal_id' => 'Unable to connect to the recipe service. Please try again.',
            ]);
        }
    }

    // Remove a recipe from the personal recipe book
    public function destroy(Request $request, string $mealId)
    {
        SavedRecipe::where('user_id', $request->user()->id)
            ->where('meal_id', $mealId)
            ->delete();

        return back()->with(
            'success',
            'Recipe removed from your Personal Recipe Book.'
        );
    }
}

