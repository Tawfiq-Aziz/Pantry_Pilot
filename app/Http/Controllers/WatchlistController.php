<?php

namespace App\Http\Controllers;

use App\Models\GroceryItem;
use App\Models\WatchlistItem;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class WatchlistController extends Controller
{
    private function userId(Request $request): int
    {
        return (int) $request->user()->id;
    }

    private function ensureOwned(WatchlistItem $item, Request $request): void
    {
        abort_unless((int) $item->user_id === $this->userId($request), 403);
    }

    private function rules(bool $isUpdate = false): array
    {
        $required = $isUpdate ? 'sometimes' : 'required';

        return [
            'name' => [$required, 'string', 'max:255'],
            'category' => [$required, 'string', 'max:100'],
            'current_quantity' => [$required, 'numeric', 'min:0', 'max:99999999'],
            'minimum_quantity' => [$required, 'numeric', 'min:0', 'max:99999999'],
            'unit' => ['nullable', 'string', 'max:50'],
        ];
    }

    public function index(Request $request)
    {
        $filter = $request->query('filter') === 'restock' ? 'restock' : 'all';

        $all = WatchlistItem::where('user_id', $this->userId($request))
            ->orderBy('name')
            ->get();

        $order = [WatchlistItem::STATUS_OUT => 0, WatchlistItem::STATUS_LOW => 1, WatchlistItem::STATUS_OK => 2];
        $all = $all->sortBy(fn ($i) => $order[$i->stock_status])->values();

        $summary = [
            'total' => $all->count(),
            'out_of_stock' => $all->where('stock_status', WatchlistItem::STATUS_OUT)->count(),
            'low' => $all->where('stock_status', WatchlistItem::STATUS_LOW)->count(),
            'in_stock' => $all->where('stock_status', WatchlistItem::STATUS_OK)->count(),
        ];
        $summary['needs_restock'] = $summary['out_of_stock'] + $summary['low'];

        $items = $filter === 'restock'
            ? $all->where('needs_restock', true)->values()
            : $all;

        return Inertia::render('Watchlist/Index', [
            'items' => $items,
            'summary' => $summary,
            'filter' => $filter,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        $data['user_id'] = $this->userId($request);

        WatchlistItem::create($data);

        return back();
    }

    public function update(Request $request, WatchlistItem $watchlistItem)
    {
        $this->ensureOwned($watchlistItem, $request);

        $watchlistItem->update($request->validate($this->rules(true)));

        return back();
    }

    public function adjust(Request $request, WatchlistItem $watchlistItem)
    {
        $this->ensureOwned($watchlistItem, $request);

        $data = $request->validate([
            'amount' => ['required', 'numeric', 'not_in:0', 'between:-99999999,99999999'],
        ]);

        $watchlistItem->update([
            'current_quantity' => max(0, round($watchlistItem->current_quantity + $data['amount'], 2)),
        ]);

        return back();
    }

    public function addToChecklist(Request $request, WatchlistItem $watchlistItem)
    {
        $this->ensureOwned($watchlistItem, $request);
        $userId = $this->userId($request);

        if (! $watchlistItem->needs_restock) {
            throw ValidationException::withMessages([
                'checklist' => "{$watchlistItem->name} is still above its minimum level.",
            ]);
        }

        $alreadyListed = GroceryItem::where('user_id', $userId)
            ->where('is_completed', false)
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($watchlistItem->name)])
            ->exists();

        if ($alreadyListed) {
            throw ValidationException::withMessages([
                'checklist' => "{$watchlistItem->name} is already on your grocery checklist.",
            ]);
        }

        GroceryItem::create([
            'user_id' => $userId,
            'name' => $watchlistItem->name,
            'category' => $watchlistItem->category,
            'quantity' => $watchlistItem->shortfall,
            'unit' => $watchlistItem->unit,
            'is_completed' => false,
        ]);

        return back();
    }

    public function destroy(Request $request, WatchlistItem $watchlistItem)
    {
        $this->ensureOwned($watchlistItem, $request);

        $watchlistItem->delete();

        return back();
    }
}
