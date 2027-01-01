<?php

namespace App\Http\Controllers;

use App\Models\CookingTimerPreset;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CookingTimerPresetController extends Controller
{
    public function index(Request $request)
    {
        $presets = CookingTimerPreset::where('user_id', $request->user()->id)
            ->orderBy('name')
            ->get(['id', 'name', 'duration_seconds']);

        return Inertia::render('CookingTimer/Index', [
            'presets' => $presets,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'duration_seconds' => ['required', 'integer', 'between:1,59999'],
        ]);

        CookingTimerPreset::create([
            ...$data,
            'user_id' => $request->user()->id,
        ]);

        return back();
    }

    public function destroy(Request $request, int $presetId)
    {
        CookingTimerPreset::where('user_id', $request->user()->id)
            ->findOrFail($presetId)
            ->delete();

        return back();
    }
}