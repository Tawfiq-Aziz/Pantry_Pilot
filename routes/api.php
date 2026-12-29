<?php

use App\Http\Controllers\GroceryBudgetController;
use App\Http\Controllers\GroceryChecklistController;
use App\Http\Controllers\Api\MealCalendarEntryController;
use Illuminate\Support\Facades\Route;

// Feature 1: Grocery Checklist REST API
Route::middleware('auth:sanctum')->prefix('checklist')->group(function () {
    Route::get('/', [GroceryChecklistController::class, 'index']);
    Route::post('/', [GroceryChecklistController::class, 'store']);
    Route::put('/{groceryItem}', [GroceryChecklistController::class, 'update']);
    Route::patch('/{groceryItem}/toggle', [GroceryChecklistController::class, 'toggle']);
    Route::delete('/{groceryItem}', [GroceryChecklistController::class, 'destroy']);
});

// Feature 2: Grocery Budget Planner REST API
Route::middleware('auth:sanctum')->prefix('budget')->group(function () {
    Route::get('/', [GroceryBudgetController::class, 'index']);
    Route::put('/', [GroceryBudgetController::class, 'updateBudget']);
    Route::post('/items', [GroceryBudgetController::class, 'storeItem']);
    Route::put('/items/{budgetItem}', [GroceryBudgetController::class, 'updateItem']);
    Route::delete('/items/{budgetItem}', [GroceryBudgetController::class, 'destroyItem']);
});

// Feature 3: Meal Journal API
Route::middleware('auth:sanctum')->apiResource(
    'meal-journal',
    \App\Http\Controllers\Api\MealJournalEntryController::class
);

// Feature 4: Meal Calendar API
Route::middleware('auth:sanctum')->apiResource(
    'meal-calendar',
    MealCalendarEntryController::class
);
