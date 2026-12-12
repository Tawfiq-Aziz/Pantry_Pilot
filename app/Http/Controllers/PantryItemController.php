<?php

namespace App\Http\Controllers;

use App\Models\PantryItem;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;

class PantryItemController extends Controller
{
    // Expiry Reminder Board: default days that count as "expiring soon".
    private const DEFAULT_WARNING_DAYS = 3;

    private const EXPIRY_FILTERS = [
        'all',
        PantryItem::STATUS_EXPIRED,
        PantryItem::STATUS_EXPIRING_SOON,
        PantryItem::STATUS_FRESH,
        PantryItem::STATUS_NO_DATE,
    ];

    private function rules(): array
    {
        return [
            'name'             => ['required', 'string', 'max:255'],
            'quantity'         => ['required', 'numeric', 'min:0'],
            'unit'             => ['nullable', 'string', 'max:50'],
            'category'         => ['required', 'string', 'max:100'],
            'storage_location' => ['required', 'string', 'max:100'],
            'expiry_date'      => ['nullable', 'date'],
        ];
    }

    private function owned(PantryItem $item): PantryItem
    {
        abort_unless((int) $item->user_id === (int) auth()->id(), 403);
        return $item;
    }

    public function index(Request $request)
    {
        $search = trim((string) $request->query('q', ''));

        $warningDays = max(1, min(30, (int) $request->query('days', self::DEFAULT_WARNING_DAYS)));
        $expiryFilter = (string) $request->query('expiry', 'all');
        if (! in_array($expiryFilter, self::EXPIRY_FILTERS, true)) {
            $expiryFilter = 'all';
        }

        $today = Carbon::today();

        $all = PantryItem::where('user_id', auth()->id())
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'ilike', "%{$search}%")
                      ->orWhere('category', 'ilike', "%{$search}%")
                      ->orWhere('storage_location', 'ilike', "%{$search}%");
                });
            })
            ->orderBy('category')
            ->orderBy('name')
            ->get()
            ->map(function (PantryItem $item) use ($warningDays, $today) {
                $item->setAttribute('days_left', $item->daysUntilExpiry($today));
                $item->setAttribute('expiry_status', $item->expiryStatus($warningDays, $today));
                return $item;
            });

        $expirySummary = [
            'total'         => $all->count(),
            'expired'       => $all->where('expiry_status', PantryItem::STATUS_EXPIRED)->count(),
            'expiring_soon' => $all->where('expiry_status', PantryItem::STATUS_EXPIRING_SOON)->count(),
            'fresh'         => $all->where('expiry_status', PantryItem::STATUS_FRESH)->count(),
            'no_date'       => $all->where('expiry_status', PantryItem::STATUS_NO_DATE)->count(),
        ];

        // With an expiry filter, show soonest-expiring first.
        $items = $expiryFilter === 'all'
            ? $all->values()
            : $all->where('expiry_status', $expiryFilter)
                ->sortBy(fn ($item) => $item->days_left ?? PHP_INT_MAX)
                ->values();

        return Inertia::render('Pantry/Index', [
            'items'         => $items,
            'search'        => $search,
            'expirySummary' => $expirySummary,
            'expiryFilter'  => $expiryFilter,
            'warningDays'   => $warningDays,
            'today'         => $today->toDateString(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        $data['user_id'] = auth()->id();

        PantryItem::create($data);

        return back();
    }

    public function update(Request $request, PantryItem $pantry)
    {
        $this->owned($pantry)->update($request->validate($this->rules()));

        return back();
    }

    public function destroy(PantryItem $pantry)
    {
        $this->owned($pantry)->delete();

        return back();
    }
}
