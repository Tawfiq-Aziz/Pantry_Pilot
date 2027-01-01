<?php

use App\Http\Controllers\GroceryBudgetController;
use App\Http\Controllers\GroceryChecklistController;
use App\Http\Controllers\GroceryPurchaseController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\RecipeController;
use App\Http\Controllers\SavedRecipeController;
use App\Http\Controllers\ShoppingWeatherController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\BarcodeLookupController;
use App\Http\Controllers\WatchlistController;
use App\Http\Controllers\CookingTimerPresetController;


// Redirect root to login
Route::get('/', function () {
    return redirect()->route('login');
});

// Dashboard
Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

// Meal Calendar Route
Route::get('/meal-calendar', function () {
    return Inertia::render('MealCalendar/Index');
})->middleware(['auth', 'verified'])->name('meal-calendar.page');

// Meal Journal Route
Route::get('/meal-journal', function () {
    return Inertia::render('MealJournal/Index');
})->middleware(['auth', 'verified'])->name('meal-journal.page');

Route::get('/serving-calculator', function () {
    return Inertia::render('ServingCalculator/Index');
})->middleware(['auth', 'verified'])->name('serving-calculator');

Route::get('/cooking-timer', [CookingTimerPresetController::class, 'index'])
    ->middleware(['auth', 'verified'])
    ->name('cooking-timer');

Route::middleware(['auth', 'verified'])
    ->prefix('cooking-timer/presets')
    ->name('cooking-timer.presets.')
    ->group(function () {
        Route::post('/', [CookingTimerPresetController::class, 'store'])->name('store');
        Route::delete('/{presetId}', [CookingTimerPresetController::class, 'destroy'])->name('destroy');
    });

// Recipe Routes
Route::middleware(['auth', 'verified'])->group(function () {

    // Feature 1: Recipe Search
    Route::get('/recipes', [RecipeController::class, 'index'])
        ->name('recipes.index');

    Route::get('/recipes/search', [RecipeController::class, 'search'])
        ->name('recipes.search');

    // Feature 2: Random Recipe Inspiration
    Route::get('/recipes/random', [RecipeController::class, 'random'])
        ->name('recipes.random');

    // Feature 3: Cuisine Explorer
    Route::get('/recipes/cuisine', [RecipeController::class, 'cuisine'])
        ->name('recipes.cuisine');

    // Feature 4: Personal Recipe Book
    Route::get('/recipes/book', [SavedRecipeController::class, 'index'])
        ->name('recipes.book');

    Route::post('/recipes/book', [SavedRecipeController::class, 'store'])
        ->name('recipes.book.store');

    Route::delete('/recipes/book/{mealId}', [SavedRecipeController::class, 'destroy'])
        ->name('recipes.book.destroy');

    // Recipe Details
    Route::get('/recipes/details/{id}', [RecipeController::class, 'show'])
        ->name('recipes.details');
});

// Profile Routes
Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

// Pantry Inventory Routes
Route::middleware(['auth', 'verified'])->resource(
    'pantry',
    \App\Http\Controllers\PantryItemController::class
)->only(['index', 'store', 'update', 'destroy']);

// Grocery Checklist Routes
Route::middleware(['auth', 'verified'])->prefix('checklist')->name('checklist.')->group(function () {
    Route::get('/', [GroceryChecklistController::class, 'index'])->name('index');
    Route::get('/reports', [GroceryPurchaseController::class, 'index'])->name('reports');
    Route::post('/purchases', [GroceryPurchaseController::class, 'store'])->name('purchases.store');
    Route::put('/purchases/{purchase}', [GroceryPurchaseController::class, 'update'])->name('purchases.update');
    Route::delete('/purchases/{purchase}', [GroceryPurchaseController::class, 'destroy'])->name('purchases.destroy');
    Route::post('/', [GroceryChecklistController::class, 'store'])->name('store');
    Route::put('/{groceryItem}', [GroceryChecklistController::class, 'update'])->name('update');
    Route::patch('/{groceryItem}/toggle', [GroceryChecklistController::class, 'toggle'])->name('toggle');
    Route::delete('/{groceryItem}', [GroceryChecklistController::class, 'destroy'])->name('destroy');
});

Route::middleware(['auth', 'verified', 'throttle:60,1'])->prefix('checklist/weather')->name('weather.')->group(function () {
    Route::get('/cities', [ShoppingWeatherController::class, 'cities'])->name('cities');
    Route::get('/forecast', [ShoppingWeatherController::class, 'forecast'])->name('forecast');
    Route::post('/recommend', [ShoppingWeatherController::class, 'recommend'])->name('recommend');
});

// Grocery Budget Planner Routes
Route::middleware(['auth', 'verified'])->prefix('budget')->name('budget.')->group(function () {
    Route::get('/', [GroceryBudgetController::class, 'index'])->name('index');
    Route::put('/', [GroceryBudgetController::class, 'updateBudget'])->name('update');
    Route::post('/items', [GroceryBudgetController::class, 'storeItem'])->name('items.store');
    Route::put('/items/{budgetItem}', [GroceryBudgetController::class, 'updateItem'])->name('items.update');
    Route::delete('/items/{budgetItem}', [GroceryBudgetController::class, 'destroyItem'])->name('items.destroy');
});
// Barcode Product Lookup Routes (Open Food Facts)
Route::middleware(['auth', 'verified'])->prefix('barcode')->name('barcode.')->group(function () {
    Route::get('/', [BarcodeLookupController::class, 'index'])->name('index');
    Route::get('/lookup', [BarcodeLookupController::class, 'lookup'])->name('lookup');
});
// Low-Stock Watchlist Routes
Route::middleware(['auth', 'verified'])->prefix('watchlist')->name('watchlist.')->group(function () {
    Route::get('/', [WatchlistController::class, 'index'])->name('index');
    Route::post('/', [WatchlistController::class, 'store'])->name('store');
    Route::put('/{watchlistItem}', [WatchlistController::class, 'update'])->name('update');
    Route::patch('/{watchlistItem}/adjust', [WatchlistController::class, 'adjust'])->name('adjust');
    Route::post('/{watchlistItem}/checklist', [WatchlistController::class, 'addToChecklist'])->name('checklist');
    Route::delete('/{watchlistItem}', [WatchlistController::class, 'destroy'])->name('destroy');
});

require __DIR__.'/auth.php';
