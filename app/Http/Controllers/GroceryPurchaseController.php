<?php

namespace App\Http\Controllers;

use App\Models\GroceryItem;
use App\Models\GroceryPurchase;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class GroceryPurchaseController extends Controller
{
    private function receiptRules(Request $request): array
    {
        $zone = $request->validate(['timezone' => 'sometimes|timezone'])['timezone'] ?? 'UTC';

        return [
            'purchased_on' => 'required|date_format:Y-m-d|before_or_equal:'.now($zone)->toDateString(),
            'items.*.actual' => 'required|numeric|decimal:0,2|min:0|max:999999999.99',
        ];
    }

    public function index(Request $request)
    {
        $data = $request->validate([
            'period' => 'sometimes|in:week,month',
            'date' => 'sometimes|date_format:Y-m-d',
        ]);
        $period = $data['period'] ?? 'month';
        $date = CarbonImmutable::parse($data['date'] ?? 'today');
        $start = $period === 'week' ? $date->startOfWeek(1) : $date->startOfMonth();
        $next = $period === 'week' ? $start->addWeek() : $start->addMonth();

        return Inertia::render('Checklist/Reports', [
            'period' => $period,
            'start' => $start->toDateString(),
            'previous' => $start->subDay()->toDateString(),
            'next' => $next->toDateString(),
            'purchases' => GroceryPurchase::where('user_id', $request->user()->id)
                ->whereBetween('purchased_on', [$start->toDateString(), $next->subDay()->toDateString()])
                ->orderByDesc('purchased_on')->orderByDesc('id')
                ->get(['id', 'purchased_on', 'items', 'total_cents']),
        ]);
    }

    public function store(Request $request)
    {
        $checkout = $request->input('source') === 'checklist';
        $data = $request->validate([
            'source' => 'required|in:checklist,manual',
            ...$this->receiptRules($request),
            'items' => 'required|array|list|min:1|max:500',
            ...($checkout ? [
                'items.*.id' => 'required|integer|distinct',
            ] : [
                'items.*.name' => 'required|string|max:255',
                'items.*.category' => 'required|string|max:100',
                'items.*.quantity' => 'required|numeric|min:0.01|max:99999999.99',
                'items.*.unit' => 'nullable|string|max:50',
            ]),
        ]);

        DB::transaction(function () use ($request, $data, $checkout) {
            $userId = $request->user()->id;
            $rows = collect($data['items']);
            $checked = null;
            if ($checkout) {
                $checked = GroceryItem::where('user_id', $userId)->where('is_completed', true)
                    ->whereIn('id', $rows->pluck('id'))->lockForUpdate()->get()->keyBy('id');
                if ($checked->count() !== $rows->count()) {
                    throw ValidationException::withMessages(['items' => 'Your checklist changed. Refresh the page and try again.']);
                }
            }

            // Snapshot the receipt before removing only the purchased checklist rows.
            $items = $rows->map(function ($row) use ($checked) {
                $item = isset($checked) ? $checked->get($row['id']) : null;

                return [
                    'name' => $item ? $item->name : $row['name'],
                    'category' => $item ? $item->category : $row['category'],
                    'quantity' => $item ? $item->quantity : (float) $row['quantity'],
                    'unit' => $item ? $item->unit : ($row['unit'] ?? null),
                    'estimated_cents' => $item?->estimated_cost === null ? null : (int) round($item->estimated_cost * 100),
                    'actual_cents' => (int) round($row['actual'] * 100),
                ];
            });

            GroceryPurchase::create([
                'user_id' => $userId, 'purchased_on' => $data['purchased_on'],
                'items' => $items->all(), 'total_cents' => $items->sum('actual_cents'),
            ]);
            if ($checkout) {
                GroceryItem::whereKey($checked->keys()->all())->delete();
            }
        });

        return to_route('checklist.reports', ['period' => $request->input('period') === 'week' ? 'week' : 'month', 'date' => $data['purchased_on']]);
    }

    public function update(Request $request, GroceryPurchase $purchase)
    {
        abort_unless($purchase->user_id === $request->user()->id, 403);
        $items = $purchase->items;
        $data = $request->validate([
            ...$this->receiptRules($request),
            'items' => 'required|array|list|size:'.count($items),
        ]);
        foreach ($data['items'] as $index => $row) {
            $items[$index]['actual_cents'] = (int) round($row['actual'] * 100);
        }
        $purchase->update(['purchased_on' => $data['purchased_on'], 'items' => $items, 'total_cents' => array_sum(array_column($items, 'actual_cents'))]);

        return to_route('checklist.reports', ['period' => $request->input('period') === 'week' ? 'week' : 'month', 'date' => $data['purchased_on']]);
    }

    public function destroy(Request $request, GroceryPurchase $purchase)
    {
        abort_unless($purchase->user_id === $request->user()->id, 403);
        $purchase->delete();

        return back();
    }
}
