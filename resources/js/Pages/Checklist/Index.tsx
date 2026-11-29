import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEventHandler, useMemo, useState } from 'react';

interface GroceryItem {
    id: number;
    name: string;
    category: string;
    quantity: number;
    unit: string | null;
    is_completed: boolean;
}

interface Props {
    items: GroceryItem[];
    activeCategory: string;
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

export default function Index({ items, activeCategory }: Props) {
    const [selectedCategory, setSelectedCategory] = useState(activeCategory || '');
    const [editingId, setEditingId] = useState<number | null>(null);

    const addForm = useForm({
        name: '',
        category: 'Produce',
        quantity: '1',
        unit: '',
    });

    const editForm = useForm({
        name: '',
        category: 'Produce',
        quantity: '1',
        unit: '',
    });

    const filteredItems = useMemo(() => {
        if (!selectedCategory) return items;
        return items.filter((item) => item.category === selectedCategory);
    }, [items, selectedCategory]);

    const groupedItems = useMemo(() => {
        return filteredItems.reduce<Record<string, GroceryItem[]>>((acc, item) => {
            if (!acc[item.category]) acc[item.category] = [];
            acc[item.category].push(item);
            return acc;
        }, {});
    }, [filteredItems]);

    const completedCount = items.filter((i) => i.is_completed).length;

    const submitAdd: FormEventHandler = (e) => {
        e.preventDefault();
        addForm.post(route('checklist.store'), {
            preserveScroll: true,
            onSuccess: () => addForm.reset('name', 'unit'),
        });
    };

    const toggleItem = (item: GroceryItem) => {
        router.patch(route('checklist.toggle', item.id), {}, { preserveScroll: true });
    };

    const startEdit = (item: GroceryItem) => {
        editForm.setData({
            name: item.name,
            category: item.category,
            quantity: String(item.quantity),
            unit: item.unit ?? '',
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
        router.delete(route('checklist.destroy', item.id), { preserveScroll: true });
    };

    const errorText = (msg?: string) =>
        msg ? <p className="mt-1 text-xs text-red-600">{msg}</p> : null;

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-800">
                            Grocery Checklist
                        </h2>
                        <p className="text-sm text-gray-500">
                            Organize items by category and check them off as you shop.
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
            <Head title="Grocery Checklist - PantryPilot" />

            <div className="min-h-screen bg-gray-50 py-8">
                <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {/* Add Item Card */}
                    <section className="rounded-2xl bg-white p-6 shadow-sm">
                        <h3 className="mb-4 text-base font-semibold text-gray-900">
                            Add Grocery Item
                        </h3>
                        <form
                            onSubmit={submitAdd}
                            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
                        >
                            <div className="lg:col-span-2">
                                <label className="mb-1 block text-xs font-medium text-gray-600">
                                    Item Name
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g., Organic Spinach"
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
                                {errorText(addForm.errors.category)}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-gray-600">
                                        Qty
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
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-gray-600">
                                        Unit
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="kg / pcs"
                                        value={addForm.data.unit}
                                        onChange={(e) => addForm.setData('unit', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div className="flex items-end">
                                <button
                                    type="submit"
                                    disabled={addForm.processing}
                                    className="w-full rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-800 disabled:opacity-50"
                                >
                                    {addForm.processing ? 'Adding...' : '+ Add Item'}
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
                        {CATEGORIES.filter((cat) =>
                            items.some((item) => item.category === cat),
                        ).map((cat) => (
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
                                {cat} ({items.filter((i) => i.category === cat).length})
                            </button>
                        ))}
                    </div>

                    {/* Grouped Checklist */}
                    {Object.keys(groupedItems).length === 0 ? (
                        <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
                            <p className="text-4xl">🛒</p>
                            <h3 className="mt-3 text-base font-semibold text-gray-900">
                                Your checklist is empty
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                Add grocery items above to start organizing your shopping trip.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {Object.entries(groupedItems).map(([category, categoryItems]) => (
                                <section
                                    key={category}
                                    className="overflow-hidden rounded-2xl bg-white shadow-sm"
                                >
                                    <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/70 px-6 py-3">
                                        <h4 className="text-sm font-semibold text-gray-800">
                                            {category}
                                        </h4>
                                        <span className="text-xs text-gray-500">
                                            {categoryItems.filter((i) => i.is_completed).length}/
                                            {categoryItems.length} done
                                        </span>
                                    </div>

                                    <ul className="divide-y divide-gray-100">
                                        {categoryItems.map((item) => (
                                            <li key={item.id} className="px-6 py-3.5">
                                                {editingId === item.id ? (
                                                    <form
                                                        onSubmit={submitEdit}
                                                        className="grid gap-3 sm:grid-cols-5"
                                                    >
                                                        <input
                                                            type="text"
                                                            value={editForm.data.name}
                                                            onChange={(e) =>
                                                                editForm.setData('name', e.target.value)
                                                            }
                                                            className={`${inputClass} sm:col-span-2`}
                                                            required
                                                        />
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
                                                        <div className="flex gap-2">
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
                                                                required
                                                            />
                                                            <input
                                                                type="text"
                                                                placeholder="unit"
                                                                value={editForm.data.unit}
                                                                onChange={(e) =>
                                                                    editForm.setData(
                                                                        'unit',
                                                                        e.target.value,
                                                                    )
                                                                }
                                                                className={inputClass}
                                                            />
                                                        </div>
                                                        <div className="flex items-center justify-end gap-2">
                                                            <button
                                                                type="submit"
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
                                                    </form>
                                                ) : (
                                                    <div className="flex items-center justify-between gap-4">
                                                        <label className="flex cursor-pointer items-center gap-3">
                                                            <input
                                                                type="checkbox"
                                                                checked={item.is_completed}
                                                                onChange={() => toggleItem(item)}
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
                                                                {item.unit ? ` ${item.unit}` : ''}
                                                            </span>
                                                        </label>

                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => startEdit(item)}
                                                                className="rounded-md px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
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
