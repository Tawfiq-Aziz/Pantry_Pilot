<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesApiUser;
use App\Models\GroceryBudget;
use App\Models\GroceryItem;
use App\Models\GroceryPurchase;
use Illuminate\Http\Request;
use Inertia\Inertia;

class GroceryChecklistController extends Controller
{
    use ResolvesApiUser;

    private function rules(bool $isUpdate = false): array
    {
        return [
            'name' => [$isUpdate ? 'sometimes' : 'required', 'string', 'max:255'],
            'category' => [$isUpdate ? 'sometimes' : 'required', 'string', 'max:100'],
            'quantity' => ['sometimes', 'numeric', 'min:0.01'],
            'expected_price' => ['nullable', 'numeric', 'min:0', 'max:99999999.99'],
            'unit' => ['nullable', 'string', 'max:50'],
            'is_completed' => ['sometimes', 'boolean'],
        ];
    }

    public function index(Request $request)
    {
        $userId = $this->resolveUserId($request);
        $category = trim((string) $request->query('category', ''));

        $json = $this->wantsJson($request);
        $items = GroceryItem::where('user_id', $userId)
            ->when($json && $category !== '', fn ($q) => $q->where('category', $category))
            ->when($json && $request->has('completed'), function ($q) use ($request) {
                $q->where('is_completed', filter_var($request->query('completed'), FILTER_VALIDATE_BOOLEAN));
            })
            ->orderBy('is_completed')
            ->orderBy('category')
            ->orderBy('name')
            ->get();

        if ($json) {
            $completedCount = $items->where('is_completed', true)->count();

            return response()->json([
                'items' => $items,
                'grouped_by_category' => $items->groupBy('category'),
                'summary' => [
                    'total' => $items->count(),
                    'completed' => $completedCount,
                    'pending' => $items->count() - $completedCount,
                ],
            ]);
        }

        return Inertia::render('Checklist/Index', [
            'items' => $items,
            'available_budget' => GroceryBudget::where('user_id', $userId)->value('available_budget'),
            'monthSpent' => Inertia::optional(function () use ($request, $userId) {
                $date = $request->validate(['month' => 'required|date_format:Y-m-d'])['month'];
                $start = \Illuminate\Support\Carbon::parse($date)->startOfMonth();

                return (int) GroceryPurchase::where('user_id', $userId)
                    ->whereBetween('purchased_on', [$start->toDateString(), $start->copy()->endOfMonth()->toDateString()])
                    ->sum('total_cents');
            }),
            'activeCategory' => $category,
        ]);
    }

    public function store(Request $request)
    {
        $userId = $this->resolveUserId($request);
        $data = $request->validate($this->rules());
        $data['user_id'] = $userId;
        $data['quantity'] = $data['quantity'] ?? 1;
        $data['is_completed'] = $data['is_completed'] ?? false;

        $item = GroceryItem::create($data);

        if ($this->wantsJson($request)) {
            return response()->json([
                'message' => 'Grocery item added to checklist.',
                'item' => $item,
            ], 201);
        }

        return redirect()->route('checklist.index');
    }

    public function update(Request $request, GroceryItem $groceryItem)
    {
        $userId = $this->resolveUserId($request);
        $this->ensureOwned($groceryItem->user_id, $userId);

        $groceryItem->update($request->validate($this->rules(true)));

        if ($this->wantsJson($request)) {
            return response()->json([
                'message' => 'Grocery item updated.',
                'item' => $groceryItem->fresh(),
            ]);
        }

        return redirect()->route('checklist.index');
    }

    public function toggle(Request $request, GroceryItem $groceryItem)
    {
        $userId = $this->resolveUserId($request);
        $this->ensureOwned($groceryItem->user_id, $userId);

        $groceryItem->update([
            'is_completed' => !$groceryItem->is_completed,
        ]);

        if ($this->wantsJson($request)) {
            return response()->json([
                'message' => $groceryItem->is_completed
                    ? 'Grocery item marked as completed.'
                    : 'Grocery item marked as pending.',
                'item' => $groceryItem->fresh(),
            ]);
        }

        return redirect()->route('checklist.index');
    }

    public function destroy(Request $request, GroceryItem $groceryItem)
    {
        $userId = $this->resolveUserId($request);
        $this->ensureOwned($groceryItem->user_id, $userId);

        $groceryItem->delete();

        if ($this->wantsJson($request)) {
            return response()->json([
                'message' => 'Grocery item removed from checklist.',
            ]);
        }

        return redirect()->route('checklist.index');
    }
}
