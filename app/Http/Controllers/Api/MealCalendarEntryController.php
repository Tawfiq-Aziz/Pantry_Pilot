<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MealCalendarEntry;
use Illuminate\Http\Request;

class MealCalendarEntryController extends Controller
{
    // Get all meal calendar entries
    public function index(Request $request)
    {
        $entries = MealCalendarEntry::where(
            'user_id',
            $request->user()->id
        )->orderBy('meal_date')->get();

        return response()->json($entries);
    }

    // Create a new meal entry
    public function store(Request $request)
    {
        $validated = $request->validate([
            'meal_date' => 'required|date',
            'meal_type' => 'required|string|max:20',
            'meal_name' => 'required|string|max:255',
            'notes' => 'nullable|string',
        ]);

        $validated['user_id'] = $request->user()->id;

        $entry = MealCalendarEntry::create($validated);

        return response()->json([
            'message' => 'Meal added successfully.',
            'data' => $entry
        ], 201);
    }

    // Get a specific meal entry
    public function show(Request $request, $id)
    {
        $entry = MealCalendarEntry::where(
            'user_id',
            $request->user()->id
        )->findOrFail($id);

        return response()->json($entry);
    }

    // Update a meal entry
    public function update(Request $request, $id)
    {
        $entry = MealCalendarEntry::where(
            'user_id',
            $request->user()->id
        )->findOrFail($id);

        $validated = $request->validate([
            'meal_date' => 'sometimes|required|date',
            'meal_type' => 'sometimes|required|string|max:20',
            'meal_name' => 'sometimes|required|string|max:255',
            'notes' => 'nullable|string',
        ]);

        $entry->update($validated);

        return response()->json([
            'message' => 'Meal updated successfully.',
            'data' => $entry
        ]);
    }

    // Delete a meal entry
    public function destroy(Request $request, $id)
    {
        $entry = MealCalendarEntry::where(
            'user_id',
            $request->user()->id
        )->findOrFail($id);

        $entry->delete();

        return response()->json([
            'message' => 'Meal deleted successfully.'
        ]);
    }
}
