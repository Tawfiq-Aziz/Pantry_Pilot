import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { FormEventHandler, useState } from 'react';

type StockStatus = 'out_of_stock' | 'low' | 'in_stock';

interface WatchlistItem {
    id: number;
    name: string;
    category: string;
    current_quantity: number;
    minimum_quantity: number;
    unit: string | null;
    stock_status: StockStatus;
    needs_restock: boolean;
    shortfall: number;
}

interface Summary {
    total: number;
    out_of_stock: number;
    low: number;
    in_stock: number;
    needs_restock: number;
}

interface Props {
    items: WatchlistItem[];
    summary: Summary;
    filter: 'all' | 'restock';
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

const STATUS_STYLE: Record<StockStatus, { label: string; badge: string; bar: string }> = {
    out_of_stock: { label: 'Out of stock', badge: 'bg-red-100 text-red-700', bar: 'bg-red-500' },
    low: { label: 'Low stock', badge: 'bg-amber-100 text-amber-800', bar: 'bg-amber-500' },
    in_stock: { label: 'In stock', badge: 'bg-green-100 text-green-800', bar: 'bg-green-600' },
};

const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-700 focus:ring-green-700';

const emptyForm = {
    name: '',
    category: 'Pantry Staples',
    current_quantity: '0',
    minimum_quantity: '1',
    unit: '',
};

const fmt = (n: number) => String(Number(n.toFixed(2)));

export default function Index({ items, summary, filter }: Props) {
    const { errors } = usePage().props as { errors: Record<string, string> };
    const [editingId, setEditingId] = useState<number | null>(null);

    const addForm = useForm({ ...emptyForm });
    const editForm = useForm({ ...emptyForm });

    const submitAdd: FormEventHandler = (e) => {
        e.preventDefault();
        addForm.post(route('watchlist.store'), {
            preserveScroll: true,
            onSuccess: () => addForm.reset(),
        });
    };

    const startEdit = (item: WatchlistItem) => {
        editForm.setData({
            name: item.name,
            category: item.category,
            current_quantity: String(item.current_quantity),
            minimum_quantity: String(item.minimum_quantity),
            unit: item.unit ?? '',
        });
        editForm.clearErrors();
        setEditingId(item.id);
    };

    const submitEdit: FormEventHandler = (e) => {
        e.preventDefault();
        if (editingId === null) return;
        editForm.put(route('watchlist.update', editingId), {
            preserveScroll: true,
            onSuccess: () => setEditingId(null),
        });
    };

    const adjust = (item: WatchlistItem, amount: number) => {
        router.patch(route('watchlist.adjust', item.id), { amount }, { preserveScroll: true });
    };

    const addToChecklist = (item: WatchlistItem) => {
        router.post(route('watchlist.checklist', item.id), {}, { preserveScroll: true });
    };

    const removeItem = (item: WatchlistItem) => {
        router.delete(route('watchlist.destroy', item.id), { preserveScroll: true });
    };

    const errorText = (msg?: string) =>
        msg ? <p className="mt-1 text-xs text-red-600">{msg}</p> : null;

    const qtyFields = (form: typeof addForm) => (
        <>
            <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                    Current Qty
                </label>
                <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.data.current_quantity}
                    onChange={(e) => form.setData('current_quantity', e.target.value)}
                    className={inputClass}
                    required
                />
                {errorText(form.errors.current_quantity)}
            </div>
            <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                    Minimum Level
                </label>
                <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.data.minimum_quantity}
                    onChange={(e) => form.setData('minimum_quantity', e.target.value)}
                    className={inputClass}
                    required
                />
                {errorText(form.errors.minimum_quantity)}
            </div>
            <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Unit</label>
                <input
                    type="text"
                    placeholder="kg / pcs"
                    value={form.data.unit}
                    onChange={(e) => form.setData('unit', e.target.value)}
                    className={inputClass}
                />
                {errorText(form.errors.unit)}
            </div>
        </>
    );

    const nameCategoryFields = (form: typeof addForm) => (
        <>
            <div className="lg:col-span-2">
                <label className="mb-1 block text-xs font-medium text-gray-600">
                    Essential Item
                </label>
                <input
                    type="text"
                    placeholder="e.g., Rice"
                    value={form.data.name}
                    onChange={(e) => form.setData('name', e.target.value)}
                    className={inputClass}
                    required
                />
                {errorText(form.errors.name)}
            </div>
            <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Category</label>
                <select
                    value={form.data.category}
                    onChange={(e) => form.setData('category', e.target.value)}
                    className={inputClass}
                >
                    {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                            {cat}
                        </option>
                    ))}
                </select>
                {errorText(form.errors.category)}
            </div>
        </>
    );

    const filterPill = (value: 'all' | 'restock', label: string) => (
        <Link
            href={route('watchlist.index', value === 'restock' ? { filter: 'restock' } : {})}
            preserveScroll
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                filter === value
                    ? 'bg-green-700 text-white'
                    : 'bg-white text-gray-600 shadow-sm hover:bg-gray-100'
            }`}
        >
            {label}
        </Link>
    );

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-800">
                            Low-Stock Watchlist
                        </h2>
                        <p className="text-sm text-gray-500">
                            Track essential supplies and see what needs replenishing.
                        </p>
                    </div>
                    <span
                        className={`rounded-full px-3 py-1 text-sm font-medium ${
                            summary.needs_restock > 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-green-100 text-green-800'
                        }`}
                    >
                        {summary.needs_restock} need restocking
                    </span>
                </div>
            }
        >
            <Head title="Low-Stock Watchlist - PantryPilot" />

            <div className="min-h-screen bg-gray-50 py-8">
                <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {/* Summary */}
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        {[
                            { label: 'Tracked items', value: summary.total, color: 'text-gray-900' },
                            { label: 'Out of stock', value: summary.out_of_stock, color: 'text-red-600' },
                            { label: 'Low stock', value: summary.low, color: 'text-amber-600' },
                            { label: 'In stock', value: summary.in_stock, color: 'text-green-700' },
                        ].map((card) => (
                            <div key={card.label} className="rounded-2xl bg-white p-5 shadow-sm">
                                <p className="text-xs font-medium text-gray-500">{card.label}</p>
                                <p className={`mt-1 text-2xl font-bold ${card.color}`}>
                                    {card.value}
                                </p>
                            </div>
                        ))}
                    </div>

                    {/* Add Item */}
                    <section className="rounded-2xl bg-white p-6 shadow-sm">
                        <h3 className="mb-4 text-base font-semibold text-gray-900">
                            Add Essential Item
                        </h3>
                        <form
                            onSubmit={submitAdd}
                            className="grid gap-4 sm:grid-cols-3 lg:grid-cols-7"
                        >
                            {nameCategoryFields(addForm)}
                            {qtyFields(addForm)}
                            <div className="flex items-end sm:col-span-3 lg:col-span-7">
                                <button
                                    type="submit"
                                    disabled={addForm.processing}
                                    className="rounded-lg bg-green-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-green-800 disabled:opacity-50"
                                >
                                    {addForm.processing ? 'Adding...' : '+ Add to Watchlist'}
                                </button>
                            </div>
                        </form>
                    </section>

                    {/* Filters */}
                    <div className="flex flex-wrap items-center gap-2">
                        {filterPill('all', `All (${summary.total})`)}
                        {filterPill('restock', `Needs restock (${summary.needs_restock})`)}
                    </div>

                    {errors.checklist && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                            {errors.checklist}
                        </div>
                    )}

                    {/* List */}
                    {items.length === 0 ? (
                        <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
                            <p className="text-4xl">{filter === 'restock' ? '✅' : '📋'}</p>
                            <h3 className="mt-3 text-base font-semibold text-gray-900">
                                {filter === 'restock'
                                    ? 'Everything is stocked up'
                                    : 'Your watchlist is empty'}
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                {filter === 'restock'
                                    ? 'No essential item is at or below its minimum level.'
                                    : 'Add essential items above with a minimum stock level.'}
                            </p>
                        </div>
                    ) : (
                        <ul className="space-y-3">
                            {items.map((item) => {
                                const style = STATUS_STYLE[item.stock_status];
                                const unit = item.unit ? ` ${item.unit}` : '';
                                const percent =
                                    item.minimum_quantity > 0
                                        ? Math.min(
                                              100,
                                              (item.current_quantity / (item.minimum_quantity * 2)) * 100,
                                          )
                                        : item.current_quantity > 0
                                          ? 100
                                          : 0;

                                return (
                                    <li key={item.id} className="rounded-2xl bg-white p-5 shadow-sm">
                                        {editingId === item.id ? (
                                            <form
                                                onSubmit={submitEdit}
                                                className="grid gap-4 sm:grid-cols-3 lg:grid-cols-7"
                                            >
                                                {nameCategoryFields(editForm)}
                                                {qtyFields(editForm)}
                                                <div className="flex items-center justify-end gap-2 sm:col-span-3 lg:col-span-7">
                                                    <button
                                                        type="submit"
                                                        disabled={editForm.processing}
                                                        className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-50"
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
                                            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h4 className="text-base font-semibold text-gray-900">
                                                            {item.name}
                                                        </h4>
                                                        <span
                                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${style.badge}`}
                                                        >
                                                            {style.label}
                                                        </span>
                                                        <span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                                                            {item.category}
                                                        </span>
                                                    </div>
                                                    <p className="mt-1 text-sm text-gray-600">
                                                        <span className="font-semibold text-gray-900">
                                                            {fmt(item.current_quantity)}
                                                            {unit}
                                                        </span>{' '}
                                                        on hand · minimum {fmt(item.minimum_quantity)}
                                                        {unit}
                                                        {item.needs_restock && (
                                                            <span className="text-red-600">
                                                                {' '}
                                                                · buy {fmt(item.shortfall)}
                                                                {unit}
                                                            </span>
                                                        )}
                                                    </p>
                                                    <div className="mt-2 h-2 w-full max-w-sm overflow-hidden rounded-full bg-gray-100">
                                                        <div
                                                            className={`h-full rounded-full ${style.bar}`}
                                                            style={{ width: `${percent}%` }}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-2">
                                                    <div className="flex items-center overflow-hidden rounded-lg border border-gray-200">
                                                        <button
                                                            type="button"
                                                            onClick={() => adjust(item, -1)}
                                                            disabled={item.current_quantity <= 0}
                                                            className="px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40"
                                                            aria-label={`Use one ${item.name}`}
                                                        >
                                                            −
                                                        </button>
                                                        <span className="border-x border-gray-200 px-3 py-1.5 text-xs text-gray-500">
                                                            1
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => adjust(item, 1)}
                                                            className="px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
                                                            aria-label={`Add one ${item.name}`}
                                                        >
                                                            +
                                                        </button>
                                                    </div>
                                                    {item.needs_restock && (
                                                        <button
                                                            type="button"
                                                            onClick={() => addToChecklist(item)}
                                                            className="rounded-md bg-green-50 px-2.5 py-1.5 text-xs font-medium text-green-800 hover:bg-green-100"
                                                        >
                                                            + Grocery checklist
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => startEdit(item)}
                                                        className="rounded-md px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeItem(item)}
                                                        className="rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
