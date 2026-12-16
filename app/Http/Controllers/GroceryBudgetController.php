<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ResolvesApiUser;
use App\Models\GroceryItem;
use App\Models\GroceryBudget;
use Illuminate\Http\Request;

class GroceryBudgetController extends Controller
{
    use ResolvesApiUser;

    private function itemRules(bool $isUpdate = false): array
    {
        return [
            'name' => [$isUpdate ? 'sometimes' : 'required', 'string', 'max:255'],
            'category' => [$isUpdate ? 'sometimes' : 'required', 'string', 'max:100'],
            'expected_price' => [$isUpdate ? 'sometimes' : 'required', 'numeric', 'min:0'],
            'quantity' => [$isUpdate ? 'sometimes' : 'required', 'numeric', 'min:0.01'],
        ];
    }

    private function buildBudgetPayload(int $userId): array
    {
        $budget = GroceryBudget::where('user_id', $userId)->value('available_budget');

        $items = GroceryItem::where('user_id', $userId)
            ->whereNotNull('expected_price')
            ->orderBy('category')
            ->orderBy('name')
            ->get();

        $totalEstimated = round($items->sum(fn (GroceryItem $item) => $item->estimated_cost), 2);
        $available = round((float) $budget, 2);
        $remaining = round($available - $totalEstimated, 2);

        return [
            'available_budget' => $available,
            'total_estimated_cost' => $totalEstimated,
            'remaining_budget' => $remaining,
            'is_over_budget' => $remaining < 0,
            'items' => $items,
        ];
    }

    public function index(Request $request)
    {
        $userId = $this->resolveUserId($request);
        if ($this->wantsJson($request)) {
            return response()->json($this->buildBudgetPayload($userId));
        }

        return redirect()->route('checklist.index');
    }

    public function updateBudget(Request $request)
    {
        $userId = $this->resolveUserId($request);
        $data = $request->validate([
            'available_budget' => ['required', 'numeric', 'min:0'],
        ]);

        GroceryBudget::updateOrCreate(
            ['user_id' => $userId],
            ['available_budget' => $data['available_budget']]
        );

        if ($this->wantsJson($request)) {
            return response()->json([
                'message' => 'Available budget updated.',
                ...$this->buildBudgetPayload($userId),
            ]);
        }

        return redirect()->route('checklist.index');
    }

    public function storeItem(Request $request)
    {
        $userId = $this->resolveUserId($request);
        $data = $request->validate($this->itemRules());
        $data['user_id'] = $userId;

        $item = GroceryItem::create($data);

        if ($this->wantsJson($request)) {
            return response()->json([
                'message' => 'Budget item added.',
                'item' => $item,
                'summary' => $this->buildBudgetPayload($userId),
            ], 201);
        }

        return redirect()->route('checklist.index');
    }

    public function updateItem(Request $request, GroceryItem $budgetItem)
    {
        $userId = $this->resolveUserId($request);
        $this->ensureOwned($budgetItem->user_id, $userId);

        $budgetItem->update($request->validate($this->itemRules(true)));

        if ($this->wantsJson($request)) {
            return response()->json([
                'message' => 'Budget item updated.',
                'item' => $budgetItem->fresh(),
                'summary' => $this->buildBudgetPayload($userId),
            ]);
        }

        return redirect()->route('checklist.index');
    }

    public function destroyItem(Request $request, GroceryItem $budgetItem)
    {
        $userId = $this->resolveUserId($request);
        $this->ensureOwned($budgetItem->user_id, $userId);

        $budgetItem->update(['expected_price' => null]);

        if ($this->wantsJson($request)) {
            return response()->json([
                'message' => 'Budget item removed.',
                'summary' => $this->buildBudgetPayload($userId),
            ]);
        }

        return redirect()->route('checklist.index');
    }
}
