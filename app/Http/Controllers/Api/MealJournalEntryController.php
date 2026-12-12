<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MealJournalEntry;
use Illuminate\Http\Request;

class MealJournalEntryController extends Controller
{
    // Display all entries belonging to the authenticated user
    public function index(Request $request)
    {
        $entries = MealJournalEntry::where(
            'user_id',
            $request->user()->id
        )->orderByDesc('meal_date')->get();

        return response()->json($entries);
    }

    // Create a new meal journal entry
    public function store(Request $request)
    {
        $validated = $request->validate([
            'meal_name' => 'required|string|max:255',
            'meal_date' => 'required|date',
            'notes' => 'nullable|string',
            'rating' => 'nullable|integer|min:1|max:5',
        ]);

        $validated['user_id'] = $request->user()->id;

        $entry = MealJournalEntry::create($validated);

        return response()->json([
            'message' => 'Meal journal entry created successfully.',
            'data' => $entry
        ], 201);
    }

    // Display a specific entry
    public function show(Request $request, $id)
    {
        $entry = MealJournalEntry::where(
            'user_id',
            $request->user()->id
        )->findOrFail($id);

        return response()->json($entry);
    }

    // Update an existing entry
    public function update(Request $request, $id)
    {
        $entry = MealJournalEntry::where(
            'user_id',
            $request->user()->id
        )->findOrFail($id);

        $validated = $request->validate([
            'meal_name' => 'sometimes|required|string|max:255',
            'meal_date' => 'sometimes|required|date',
            'notes' => 'sometimes|nullable|string',
            'rating' => 'sometimes|nullable|integer|min:1|max:5',
        ]);

        $entry->update($validated);

        return response()->json([
            'message' => 'Meal journal entry updated successfully.',
            'data' => $entry
        ]);
    }

    // Delete an entry
    public function destroy(Request $request, $id)
    {
        $entry = MealJournalEntry::where(
            'user_id',
            $request->user()->id
        )->findOrFail($id);

        $entry->delete();

        return response()->json([
            'message' => 'Meal journal entry deleted successfully.'
        ]);
    }
}
