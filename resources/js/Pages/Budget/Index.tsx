import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEventHandler, useState } from 'react';

interface BudgetItem {
    id: number;
    name: string;
    category: string;
    expected_price: number;
    quantity: number;
    estimated_cost: number;
}

interface Props {
    available_budget: number;
    total_estimated_cost: number;
    remaining_budget: number;
    is_over_budget: boolean;
    items: BudgetItem[];
}

const CATEGORIES = [
    'Produce',
    'Dairy & Eggs',
    'Meat & Seafood',
    'Bakery',
    'Pantry Staples',
    'Beverages',
    'Snacks',
    'Household',
    'Other',
];

const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-700 focus:ring-green-700';

const formatCurrency = (val: number) => `$${Number(val || 0).toFixed(2)}`;

export default function Index({
    available_budget,
    total_estimated_cost,
    remaining_budget,
    is_over_budget,
    items,
}: Props) {
    const [editingId, setEditingId] = useState<number | null>(null);

    const budgetForm = useForm({
        available_budget: String(available_budget ?? 0),
    });

    const addForm = useForm({
        name: '',
        category: 'Produce',
        expected_price: '',
        quantity: '1',
    });

    const editForm = useForm({
        name: '',
        category: 'Produce',
        expected_price: '',
        quantity: '1',
    });

    const submitBudget: FormEventHandler = (e) => {
        e.preventDefault();
        budgetForm.put(route('budget.update'), { preserveScroll: true });
    };

    const submitAdd: FormEventHandler = (e) => {
        e.preventDefault();
        addForm.post(route('budget.items.store'), {
            preserveScroll: true,
            onSuccess: () => addForm.reset('name', 'expected_price'),
        });
    };

    const startEdit = (item: BudgetItem) => {
        editForm.setData({
            name: item.name,
            category: item.category,
            expected_price: String(item.expected_price),
            quantity: String(item.quantity),
        });
        editForm.clearErrors();
        setEditingId(item.id);
    };

    const submitEdit: FormEventHandler = (e) => {
        e.preventDefault();
        if (editingId === null) return;
        editForm.put(route('budget.items.update', editingId), {
            preserveScroll: true,
            onSuccess: () => setEditingId(null),
        });
    };

    const removeItem = (item: BudgetItem) => {
        router.delete(route('budget.items.destroy', item.id), { preserveScroll: true });
    };

    const usagePercent =
        available_budget > 0
            ? Math.min(100, Math.round((total_estimated_cost / available_budget) * 100))
            : total_estimated_cost > 0
              ? 100
              : 0;

    const previewCost =
        ( parseFloat(addForm.data.expected_price) || 0 ) *
        ( parseFloat(addForm.data.quantity) || 0 );

    const errorText = (msg?: string) =>
        msg ? <p className="mt-1 text-xs text-red-600">{msg}</p> : null;

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h2 className="text-xl font-semibold text-gray-800">
                        Grocery Budget Planner
                    </h2>
                    <p className="text-sm text-gray-500">
                        Estimate grocery costs and compare them against your available budget.
                    </p>
                </div>
            }
        >
            <Head title="Budget Planner - PantryPilot" />

            <div className="min-h-screen bg-gray-50 py-8">
                <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {/* Summary Cards */}
                    <section className="grid gap-5 md:grid-cols-3">
                        {/* Available Budget Card */}
                        <div className="rounded-2xl bg-white p-6 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                Available Budget
                            </p>
                            <p className="mt-2 text-3xl font-bold text-gray-900">
                                {formatCurrency(available_budget)}
                            </p>
                            <form onSubmit={submitBudget} className="mt-4 flex gap-2">
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={budgetForm.data.available_budget}
                                    onChange={(e) =>
                                        budgetForm.setData('available_budget', e.target.value)
                                    }
                                    className={inputClass}
                                    required
                                />
                                <button
                                    type="submit"
                                    disabled={budgetForm.processing}
                                    className="shrink-0 rounded-lg bg-green-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-green-800 disabled:opacity-50"
                                >
                                    Set
                                </button>
                            </form>
                            {errorText(budgetForm.errors.available_budget)}
                        </div>

                        {/* Estimated Total Cost Card */}
                        <div className="rounded-2xl bg-white p-6 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                Total Estimated Cost
                            </p>
                            <p className="mt-2 text-3xl font-bold text-gray-900">
                                {formatCurrency(total_estimated_cost)}
                            </p>
                            <div className="mt-4">
                                <div className="mb-1 flex justify-between text-xs text-gray-500">
                                    <span>Budget Usage</span>
                                    <span>{usagePercent}%</span>
                                </div>
                                <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200">
                                    <div
                                        className={`h-full transition-all ${
                                            is_over_budget ? 'bg-red-600' : 'bg-green-700'
                                        }`}
                                        style={{ width: `${usagePercent}%` }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Budget Comparison Card */}
                        <div
                            className={`rounded-2xl p-6 shadow-sm ${
                                is_over_budget
                                    ? 'border border-red-200 bg-red-50'
                                    : 'border border-green-200 bg-green-50'
                            }`}
                        >
                            <p
                                className={`text-xs font-semibold uppercase tracking-wider ${
                                    is_over_budget ? 'text-red-700' : 'text-green-800'
                                }`}
                            >
                                {is_over_budget ? 'Over Budget By' : 'Remaining Budget'}
                            </p>
                            <p
                                className={`mt-2 text-3xl font-bold ${
                                    is_over_budget ? 'text-red-700' : 'text-green-800'
                                }`}
                            >
                                {formatCurrency(Math.abs(remaining_budget))}
                            </p>
                            <p
                                className={`mt-4 text-xs font-medium ${
                                    is_over_budget ? 'text-red-700' : 'text-green-700'
                                }`}
                            >
                                {is_over_budget
                                    ? 'Your estimated groceries exceed your available budget.'
                                    : 'You are within your planned grocery budget.'}
                            </p>
                        </div>
                    </section>

                    {/* Add Budget Item Form */}
                    <section className="rounded-2xl bg-white p-6 shadow-sm">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-base font-semibold text-gray-900">
                                Add Planned Item
                            </h3>
                            <span className="text-xs font-medium text-gray-500">
                                Estimated Item Cost:{' '}
                                <strong className="text-green-800">
                                    {formatCurrency(previewCost)}
                                </strong>
                            </span>
                        </div>
                        <form
                            onSubmit={submitAdd}
                            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
                        >
                            <div>
                                <label className="mb-1 block text-xs font-medium text-gray-600">
                                    Item Name
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g., Olive Oil"
                                    value={addForm.data.name}
                                    onChange={(e) => addForm.setData('name', e.target.value)}
                                    className={inputClass}
                                    required
                                />
                                {errorText(addForm.errors.name)}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-gray-600">
                                    Category
                                </label>
                                <select
                                    value={addForm.data.category}
                                    onChange={(e) => addForm.setData('category', e.target.value)}
                                    className={inputClass}
                                >
                                    {CATEGORIES.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-gray-600">
                                    Expected Price ($)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={addForm.data.expected_price}
                                    onChange={(e) =>
                                        addForm.setData('expected_price', e.target.value)
                                    }
                                    className={inputClass}
                                    required
                                />
                                {errorText(addForm.errors.expected_price)}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-gray-600">
                                    Quantity
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    value={addForm.data.quantity}
                                    onChange={(e) => addForm.setData('quantity', e.target.value)}
                                    className={inputClass}
                                    required
                                />
                                {errorText(addForm.errors.quantity)}
                            </div>

                            <div className="flex items-end">
                                <button
                                    type="submit"
                                    disabled={addForm.processing}
                                    className="w-full rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-800 disabled:opacity-50"
                                >
                                    {addForm.processing ? 'Adding...' : '+ Add to Plan'}
                                </button>
                            </div>
                        </form>
                    </section>

                    {/* Planned Items Table */}
                    <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
                        <div className="border-b border-gray-100 px-6 py-4">
                            <h3 className="text-base font-semibold text-gray-900">
                                Planned Grocery Items ({items.length})
                            </h3>
                        </div>

                        {items.length === 0 ? (
                            <div className="p-12 text-center">
                                <p className="text-4xl">💰</p>
                                <h4 className="mt-3 text-base font-semibold text-gray-900">
                                    No planned items yet
                                </h4>
                                <p className="mt-1 text-sm text-gray-500">
                                    Add items with expected prices above to calculate your total.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-100 text-sm">
                                    <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                                        <tr>
                                            <th className="px-6 py-3">Item</th>
                                            <th className="px-6 py-3">Category</th>
                                            <th className="px-6 py-3">Expected Price</th>
                                            <th className="px-6 py-3">Qty</th>
                                            <th className="px-6 py-3">Estimated Cost</th>
                                            <th className="px-6 py-3 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {items.map((item) =>
                                            editingId === item.id ? (
                                                <tr key={item.id} className="bg-green-50/40">
                                                    <td className="px-6 py-3">
                                                        <input
                                                            type="text"
                                                            value={editForm.data.name}
                                                            onChange={(e) =>
                                                                editForm.setData(
                                                                    'name',
                                                                    e.target.value,
                                                                )
                                                            }
                                                            className={inputClass}
                                                        />
                                                    </td>
                                                    <td className="px-6 py-3">
                                                        <select
                                                            value={editForm.data.category}
                                                            onChange={(e) =>
                                                                editForm.setData(
                                                                    'category',
                                                                    e.target.value,
                                                                )
                                                            }
                                                            className={inputClass}
                                                        >
                                                            {CATEGORIES.map((cat) => (
                                                                <option key={cat} value={cat}>
                                                                    {cat}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td className="px-6 py-3">
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            value={editForm.data.expected_price}
                                                            onChange={(e) =>
                                                                editForm.setData(
                                                                    'expected_price',
                                                                    e.target.value,
                                                                )
                                                            }
                                                            className={inputClass}
                                                        />
                                                    </td>
                                                    <td className="px-6 py-3">
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0.01"
                                                            value={editForm.data.quantity}
                                                            onChange={(e) =>
                                                                editForm.setData(
                                                                    'quantity',
                                                                    e.target.value,
                                                                )
                                                            }
                                                            className={inputClass}
                                                        />
                                                    </td>
                                                    <td className="px-6 py-3 font-semibold text-gray-700">
                                                        {formatCurrency(
                                                            (parseFloat(
                                                                editForm.data.expected_price,
                                                            ) || 0) *
                                                                (parseFloat(
                                                                    editForm.data.quantity,
                                                                ) || 0),
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-3 text-right">
                                                        <div className="flex justify-end gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={submitEdit}
                                                                className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-800"
                                                            >
                                                                Save
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setEditingId(null)}
                                                                className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ) : (
                                                <tr key={item.id} className="hover:bg-gray-50/70">
                                                    <td className="px-6 py-3.5 font-medium text-gray-900">
                                                        {item.name}
                                                    </td>
                                                    <td className="px-6 py-3.5 text-gray-600">
                                                        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs">
                                                            {item.category}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-3.5 text-gray-700">
                                                        {formatCurrency(item.expected_price)}
                                                    </td>
                                                    <td className="px-6 py-3.5 text-gray-700">
                                                        {item.quantity}
                                                    </td>
                                                    <td className="px-6 py-3.5 font-semibold text-green-800">
                                                        {formatCurrency(item.estimated_cost)}
                                                    </td>
                                                    <td className="px-6 py-3.5 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => startEdit(item)}
                                                            className="mr-2 rounded-md px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => removeItem(item)}
                                                            className="rounded-md px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            ),
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
