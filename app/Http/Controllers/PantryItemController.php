<?php

namespace App\Http\Controllers;

use App\Models\PantryItem;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PantryItemController extends Controller
{
    private function rules(): array
    {
        return [
            'name'             => ['required', 'string', 'max:255'],
            'quantity'         => ['required', 'numeric', 'min:0'],
            'unit'             => ['nullable', 'string', 'max:50'],
            'category'         => ['required', 'string', 'max:100'],
            'storage_location' => ['required', 'string', 'max:100'],
        ];
    }

    private function owned(PantryItem $item): PantryItem
    {
        abort_unless($item->user_id === auth()->id(), 403);
        return $item;
    }

    public function index(Request $request)
    {
        $search = trim((string) $request->query('q', ''));

        $items = PantryItem::where('user_id', auth()->id())
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'ilike', "%{$search}%")
                      ->orWhere('category', 'ilike', "%{$search}%")
                      ->orWhere('storage_location', 'ilike', "%{$search}%");
                });
            })
            ->orderBy('category')
            ->orderBy('name')
            ->get();

        return Inertia::render('Pantry/Index', [
            'items'  => $items,
            'search' => $search,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        $data['user_id'] = auth()->id();

        PantryItem::create($data);

        return redirect()->route('pantry.index');
    }

    public function update(Request $request, PantryItem $pantry)
    {
        $this->owned($pantry)->update($request->validate($this->rules()));

        return redirect()->route('pantry.index');
    }

    public function destroy(PantryItem $pantry)
    {
        $this->owned($pantry)->delete();

        return redirect()->route('pantry.index');
    }
}
