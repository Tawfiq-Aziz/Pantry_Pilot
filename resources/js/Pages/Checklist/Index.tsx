import ShoppingForecast from '@/Components/ShoppingForecast';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEventHandler, useMemo, useState } from 'react';
import {
    categories as CATEGORIES,
    GroceryTabs,
    PurchaseButton,
} from './Purchases';

export interface GroceryItem {
    id: number;
    name: string;
    category: string;
    quantity: number;
    estimated_cost: number | null;
    expected_price: number | null;
    unit: string | null;
    is_completed: boolean;
}

interface Props {
    available_budget: number | null;
    items: GroceryItem[];
    activeCategory: string;
}

const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-700 focus:ring-green-700';

const money = (amount: number) => '$' + amount.toFixed(2);
const emptyItem = {
    name: '',
    category: 'Produce',
    quantity: '1',
    unit: '',
    expected_price: '',
};

export default function Index({
    items,
    activeCategory,
    available_budget,
}: Props) {
    const budget = useForm({
        available_budget: available_budget?.toString() ?? '',
    });
    const { groups, cents, missing, completedCount } = useMemo(() => {
        const groups = new Map<string, GroceryItem[]>();
        let cents = 0;
        let missing = 0;
        let completedCount = 0;
        for (const item of items) {
            const group = groups.get(item.category);
            if (group) group.push(item);
            else groups.set(item.category, [item]);
            if (item.estimated_cost == null) missing++;
            else cents += Math.round(item.estimated_cost * 100);
            if (item.is_completed) completedCount++;
        }
        return { groups, cents, missing, completedCount };
    }, [items]);
    const remaining = (Math.round((available_budget ?? 0) * 100) - cents) / 100;
    const categories = Array.from(new Set([...CATEGORIES, ...groups.keys()]));
    const [filter, setSelectedCategory] = useState(activeCategory || '');
    const [editingId, setEditingId] = useState<number | null>(null);

    const addForm = useForm(emptyItem);
    const editForm = useForm(emptyItem);

    const selectedCategory = groups.has(filter) ? filter : '';
    const groupedItems = Array.from(groups).filter(
        ([category]) => !selectedCategory || category === selectedCategory,
    );

    const submitAdd: FormEventHandler = (e) => {
        e.preventDefault();
        addForm.post(route('checklist.store'), {
            preserveScroll: true,
            onSuccess: () => {
                addForm.reset('name', 'unit', 'quantity', 'expected_price');
                if (selectedCategory)
                    setSelectedCategory(addForm.data.category);
            },
        });
    };

    const toggleItem = (item: GroceryItem) => {
        router.patch(
            route('checklist.toggle', item.id),
            {},
            { preserveScroll: true },
        );
    };

    const startEdit = (item: GroceryItem) => {
        editForm.setData({
            name: item.name,
            category: item.category,
            quantity: String(item.quantity),
            unit: item.unit ?? '',
            expected_price: item.expected_price?.toString() ?? '',
        });
        editForm.clearErrors();
        setEditingId(item.id);
    };

    const submitEdit: FormEventHandler = (e) => {
        e.preventDefault();
        if (editingId === null) return;
        editForm.put(route('checklist.update', editingId), {
            preserveScroll: true,
            onSuccess: () => setEditingId(null),
        });
    };

    const removeItem = (item: GroceryItem) => {
        router.delete(route('checklist.destroy', item.id), {
            preserveScroll: true,
        });
    };

    const errorText = (msg?: string) =>
        msg ? (
            <span className="mt-1 block text-xs text-red-600">{msg}</span>
        ) : null;

    const itemFields = (form: typeof addForm) => (
        <>
            <label className="text-xs font-medium text-gray-600">
                Item name
                <input
                    required
                    placeholder="Organic spinach"
                    className={inputClass}
                    value={form.data.name}
                    onChange={(e) => form.setData('name', e.target.value)}
                />
                {errorText(form.errors.name)}
            </label>
            <label className="text-xs font-medium text-gray-600">
                Category
                <select
                    className={inputClass}
                    value={form.data.category}
                    onChange={(e) => form.setData('category', e.target.value)}
                >
                    {categories.map((cat) => (
                        <option key={cat}>{cat}</option>
                    ))}
                </select>
                {errorText(form.errors.category)}
            </label>
            <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-medium text-gray-600">
                    Qty
                    <input
                        required
                        type="number"
                        min="0.01"
                        step="0.01"
                        className={inputClass}
                        value={form.data.quantity}
                        onChange={(e) =>
                            form.setData('quantity', e.target.value)
                        }
                    />
                    {errorText(form.errors.quantity)}
                </label>
                <label className="text-xs font-medium text-gray-600">
                    Unit
                    <input
                        placeholder="kg / pcs"
                        className={inputClass}
                        value={form.data.unit}
                        onChange={(e) => form.setData('unit', e.target.value)}
                    />
                    {errorText(form.errors.unit)}
                </label>
            </div>
            <label className="text-xs font-medium text-gray-600">
                Unit price ($)
                <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Optional"
                    className={inputClass}
                    value={form.data.expected_price}
                    onChange={(e) =>
                        form.setData('expected_price', e.target.value)
                    }
                />
                {errorText(form.errors.expected_price)}
                {form.data.expected_price && (
                    <span className="text-green-700">
                        Subtotal{' '}
                        {money(
                            Number(form.data.quantity) *
                                Number(form.data.expected_price),
                        )}
                    </span>
                )}
            </label>
        </>
    );

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-800">
                            Grocery Checklist & Budget
                        </h2>
                        <p className="text-sm text-gray-500">
                            Add prices as you go. Checked items stay in your
                            trip estimate.
                        </p>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                        <span className="rounded-full bg-green-100 px-3 py-1 font-medium text-green-800">
                            {completedCount} / {items.length} Completed
                        </span>
                    </div>
                </div>
            }
        >
            <Head title="Grocery Checklist & Budget - PantryPilot" />

            <div className="min-h-screen bg-gray-50 py-8">
                <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <GroceryTabs />
                        {completedCount > 0 && (
                            <PurchaseButton
                                checked={items.filter((i) => i.is_completed)}
                            />
                        )}
                    </div>
                    <section className="grid items-center gap-4 rounded-2xl bg-white p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
                        <form
                            className="sm:col-span-2"
                            onSubmit={(e) => {
                                e.preventDefault();
                                budget.put(route('budget.update'), {
                                    preserveScroll: true,
                                });
                            }}
                        >
                            <label
                                htmlFor="budget"
                                className="text-xs font-medium text-gray-600"
                            >
                                Trip budget ($)
                            </label>
                            <div className="mt-1 flex gap-2">
                                <input
                                    id="budget"
                                    required
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="Set a limit"
                                    className={inputClass}
                                    value={budget.data.available_budget}
                                    onChange={(e) =>
                                        budget.setData(
                                            'available_budget',
                                            e.target.value,
                                        )
                                    }
                                />
                                <button
                                    disabled={budget.processing}
                                    className="shrink-0 rounded-lg bg-green-700 px-4 text-sm font-medium text-white hover:bg-green-800"
                                >
                                    Save budget
                                </button>
                            </div>
                            {errorText(budget.errors.available_budget)}
                        </form>
                        <div
                            aria-live="polite"
                            className="text-sm text-gray-600"
                        >
                            Trip estimate
                            <p className="text-xl font-semibold text-gray-900">
                                {money(cents / 100)}
                            </p>
                            {!!missing && (
                                <p className="text-xs">
                                    {missing} without a price
                                </p>
                            )}
                        </div>
                        <div
                            aria-live="polite"
                            className={
                                available_budget != null && remaining < 0
                                    ? 'text-sm text-red-700'
                                    : 'text-sm text-green-800'
                            }
                        >
                            {available_budget == null
                                ? 'Budget'
                                : remaining < 0
                                  ? 'Over budget'
                                  : 'Remaining'}
                            <p className="text-xl font-semibold">
                                {available_budget == null
                                    ? 'Not set'
                                    : money(Math.abs(remaining))}
                            </p>
                            {available_budget != null && (
                                <p className="text-xs">
                                    of {money(available_budget)}
                                </p>
                            )}
                        </div>
                    </section>
                    {completedCount < items.length && <ShoppingForecast />}
                    <section className="rounded-2xl bg-white p-6 shadow-sm">
                        <h3 className="mb-4 text-base font-semibold text-gray-900">
                            Add Grocery Item
                        </h3>
                        <form
                            onSubmit={submitAdd}
                            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
                        >
                            {itemFields(addForm)}
                            <div className="pt-4">
                                <button
                                    type="submit"
                                    disabled={addForm.processing}
                                    className="w-full rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-800 disabled:opacity-50"
                                >
                                    {addForm.processing
                                        ? 'Adding...'
                                        : '+ Add Item'}
                                </button>
                            </div>
                        </form>
                    </section>

                    {/* Category Filter Pills */}
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setSelectedCategory('')}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                                selectedCategory === ''
                                    ? 'bg-green-700 text-white'
                                    : 'bg-white text-gray-600 shadow-sm hover:bg-gray-100'
                            }`}
                        >
                            All ({items.length})
                        </button>
                        {categories
                            .filter((cat) => groups.has(cat))
                            .map((cat) => (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => setSelectedCategory(cat)}
                                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                                        selectedCategory === cat
                                            ? 'bg-green-700 text-white'
                                            : 'bg-white text-gray-600 shadow-sm hover:bg-gray-100'
                                    }`}
                                >
                                    {cat} ({groups.get(cat)?.length})
                                </button>
                            ))}
                    </div>

                    {/* Grouped Checklist */}
                    {groupedItems.length === 0 ? (
                        <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
                            <p className="text-4xl">🛒</p>
                            <h3 className="mt-3 text-base font-semibold text-gray-900">
                                Your checklist is empty
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                Add grocery items above to start organizing your
                                shopping trip.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {groupedItems.map(([category, categoryItems]) => (
                                <section
                                    key={category}
                                    className="overflow-hidden rounded-2xl bg-white shadow-sm"
                                >
                                    <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/70 px-6 py-3">
                                        <h4 className="text-sm font-semibold text-gray-800">
                                            {category}
                                        </h4>
                                        <span className="text-xs text-gray-500">
                                            {
                                                categoryItems.filter(
                                                    (i) => i.is_completed,
                                                ).length
                                            }
                                            /{categoryItems.length} done
                                        </span>
                                    </div>

                                    <ul className="divide-y divide-gray-100">
                                        {categoryItems.map((item) => (
                                            <li
                                                key={item.id}
                                                className="px-6 py-3.5"
                                            >
                                                {editingId === item.id ? (
                                                    <form
                                                        onSubmit={submitEdit}
                                                        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
                                                    >
                                                        {itemFields(editForm)}
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="submit"
                                                                className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-800"
                                                            >
                                                                Save
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setEditingId(
                                                                        null,
                                                                    )
                                                                }
                                                                className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    </form>
                                                ) : (
                                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                                        <label className="flex min-w-0 cursor-pointer flex-wrap items-center gap-3 break-all">
                                                            <input
                                                                type="checkbox"
                                                                checked={
                                                                    item.is_completed
                                                                }
                                                                onChange={() =>
                                                                    toggleItem(
                                                                        item,
                                                                    )
                                                                }
                                                                className="h-4 w-4 rounded border-gray-300 text-green-700 focus:ring-green-700"
                                                            />
                                                            <span
                                                                className={`text-sm font-medium ${
                                                                    item.is_completed
                                                                        ? 'text-gray-400 line-through'
                                                                        : 'text-gray-900'
                                                                }`}
                                                            >
                                                                {item.name}
                                                            </span>
                                                            <span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                                                                {item.quantity}
                                                                {item.unit
                                                                    ? ` ${item.unit}`
                                                                    : ''}
                                                            </span>
                                                        </label>
                                                        <div className="ml-auto flex flex-wrap items-center gap-2">
                                                            <span className="text-sm font-medium text-gray-800">
                                                                {item.expected_price ==
                                                                null ? (
                                                                    <span className="text-xs text-gray-500">
                                                                        No price
                                                                    </span>
                                                                ) : (
                                                                    <>
                                                                        {item.quantity !==
                                                                            1 && (
                                                                            <span className="mr-2 text-xs text-gray-500">
                                                                                {money(
                                                                                    item.expected_price,
                                                                                )}{' '}
                                                                                each
                                                                            </span>
                                                                        )}
                                                                        {money(
                                                                            item.estimated_cost ??
                                                                                0,
                                                                        )}
                                                                    </>
                                                                )}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    startEdit(
                                                                        item,
                                                                    )
                                                                }
                                                                className="rounded-md px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    removeItem(
                                                                        item,
                                                                    )
                                                                }
                                                                className="rounded-md px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
