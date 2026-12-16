import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEventHandler, useState } from 'react';

type ExpiryStatus = 'expired' | 'expiring_soon' | 'fresh' | 'no_date';
type ExpiryFilter = 'all' | ExpiryStatus;

export interface PantryItem {
    id: number;
    name: string;
    quantity: string | number;
    unit: string | null;
    category: string;
    storage_location: string;
    expiry_date: string | null;
    days_left: number | null;
    expiry_status: ExpiryStatus;
}

interface ExpirySummary {
    total: number;
    expired: number;
    expiring_soon: number;
    fresh: number;
    no_date: number;
}

interface Props {
    items: PantryItem[];
    search: string;
    expirySummary: ExpirySummary;
    expiryFilter: ExpiryFilter;
    warningDays: number;
    today: string;
}

const inputClass =
    'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500';

// Expiry Reminder Board: colours for each expiry status
const expiryStyles: Record<ExpiryStatus, { row: string; badge: string; label: string }> = {
    expired: { row: 'border-l-4 border-l-red-500 bg-red-50', badge: 'bg-red-100 text-red-800', label: 'Expired' },
    expiring_soon: { row: 'border-l-4 border-l-amber-400 bg-amber-50', badge: 'bg-amber-100 text-amber-800', label: 'Expiring soon' },
    fresh: { row: 'border-l-4 border-l-green-500', badge: 'bg-green-100 text-green-800', label: 'Fresh' },
    no_date: { row: 'border-l-4 border-l-transparent', badge: 'bg-gray-100 text-gray-600', label: 'No date' },
};

function daysLabel(days: number | null): string {
    if (days === null) return '';
    if (days < 0) {
        const n = Math.abs(days);
        return `Expired ${n} day${n === 1 ? '' : 's'} ago`;
    }
    if (days === 0) return 'Expires today';
    if (days === 1) return 'Expires tomorrow';
    return `${days} days left`;
}

function formatDate(iso: string): string {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function Index({ items, search, expirySummary, expiryFilter, warningDays, today }: Props) {
    const [query, setQuery] = useState(search ?? '');
    const [editingId, setEditingId] = useState<number | null>(null);
    const [days, setDays] = useState(String(warningDays));

    const addForm = useForm({
        name: '',
        quantity: '',
        unit: '',
        category: '',
        storage_location: '',
        expiry_date: '',
    });

    const editForm = useForm({
        name: '',
        quantity: '1',
        unit: '',
        category: '',
        storage_location: '',
        expiry_date: '',
    });

    // Reload the page keeping search, expiry filter and warning window together.
    const reload = (params: { q?: string; expiry?: ExpiryFilter; days?: number }) => {
        router.get(
            route('pantry.index'),
            {
                q: params.q ?? search,
                expiry: params.expiry ?? expiryFilter,
                days: params.days ?? warningDays,
            },
            { preserveState: true, preserveScroll: true },
        );
    };

    const submitAdd: FormEventHandler = (e) => {
        e.preventDefault();
        addForm.post(route('pantry.store'), {
            preserveScroll: true,
            onSuccess: () => addForm.reset(),
        });
    };

    const submitSearch: FormEventHandler = (e) => {
        e.preventDefault();
        reload({ q: query });
    };

    const clearSearch = () => {
        setQuery('');
        reload({ q: '' });
    };

    const applyDays: FormEventHandler = (e) => {
        e.preventDefault();
        const n = Math.max(1, Math.min(30, parseInt(days, 10) || 3));
        setDays(String(n));
        reload({ days: n });
    };

    const startEdit = (item: PantryItem) => {
        editForm.setData({
            name: item.name,
            quantity: String(Number(item.quantity)),
            unit: item.unit ?? '',
            category: item.category,
            storage_location: item.storage_location,
            expiry_date: item.expiry_date ?? '',
        });
        editForm.clearErrors();
        setEditingId(item.id);
    };

    const submitEdit: FormEventHandler = (e) => {
        e.preventDefault();
        if (editingId === null) return;
        editForm.put(route('pantry.update', editingId), {
            preserveScroll: true,
            onSuccess: () => setEditingId(null),
        });
    };

    const removeItem = (item: PantryItem) => {
        if (confirm(`Remove ${item.name} from your pantry?`)) {
            router.delete(route('pantry.destroy', item.id), { preserveScroll: true });
        }
    };

    const errorText = (msg?: string) =>
        msg ? <p className="mt-1 text-xs text-red-600">{msg}</p> : null;

    const expiryCards: { key: ExpiryFilter; label: string; count: number; className: string }[] = [
        { key: 'all', label: 'All items', count: expirySummary.total, className: 'border-gray-300 text-gray-800' },
        { key: 'expired', label: 'Expired', count: expirySummary.expired, className: 'border-red-400 text-red-700' },
        { key: 'expiring_soon', label: `Expiring in ≤ ${warningDays} days`, count: expirySummary.expiring_soon, className: 'border-amber-400 text-amber-700' },
        { key: 'fresh', label: 'Fresh', count: expirySummary.fresh, className: 'border-green-400 text-green-700' },
        { key: 'no_date', label: 'No expiry date', count: expirySummary.no_date, className: 'border-gray-300 text-gray-500' },
    ];

    return (
        <AuthenticatedLayout
            header={<h2 className="text-xl font-semibold leading-tight text-gray-800">Pantry Inventory</h2>}
        >
            <Head title="Pantry Inventory" />

            <div className="py-8">
                <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {/* Expiry Reminder Board */}
                    <section className="space-y-3 rounded-lg bg-white p-4 shadow">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-base font-semibold text-gray-800">Expiry Reminder Board</h3>
                            <form onSubmit={applyDays} className="flex items-center gap-2 text-sm text-gray-700">
                                <label htmlFor="warning-days">Warn me within</label>
                                <input id="warning-days" type="number" min={1} max={30} value={days}
                                    onChange={(e) => setDays(e.target.value)}
                                    className="w-16 rounded-md border border-gray-300 px-2 py-1 text-sm" />
                                <span>days</span>
                                <button type="submit" className="rounded-md bg-gray-800 px-3 py-1 text-white">Apply</button>
                                <span className="ml-2 text-xs text-gray-500">Today: {formatDate(today)}</span>
                            </form>
                        </div>

                        {(expirySummary.expired > 0 || expirySummary.expiring_soon > 0) && (
                            <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                                {expirySummary.expired > 0 && (
                                    <span className="font-semibold text-red-700">
                                        {expirySummary.expired} item{expirySummary.expired === 1 ? ' has' : 's have'} expired.{' '}
                                    </span>
                                )}
                                {expirySummary.expiring_soon > 0 && (
                                    <span>
                                        {expirySummary.expiring_soon} item{expirySummary.expiring_soon === 1 ? ' is' : 's are'} expiring within {warningDays} day{warningDays === 1 ? '' : 's'}. Use {expirySummary.expiring_soon === 1 ? 'it' : 'them'} first!
                                    </span>
                                )}
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                            {expiryCards.map((c) => (
                                <button key={c.key} type="button" onClick={() => reload({ expiry: c.key })}
                                    className={`rounded-lg border-2 bg-white p-3 text-left transition hover:shadow ${c.className} ${
                                        expiryFilter === c.key ? 'ring-2 ring-indigo-500 ring-offset-1' : ''
                                    }`}>
                                    <div className="text-2xl font-bold">{c.count}</div>
                                    <div className="text-xs font-medium uppercase tracking-wide">{c.label}</div>
                                </button>
                            ))}
                        </div>
                    </section>

                    {/* Add item */}
                    <form onSubmit={submitAdd} className="grid grid-cols-1 gap-3 rounded-lg bg-white p-4 shadow md:grid-cols-7">
                        <div className="md:col-span-2">
                            <input className={inputClass} placeholder="Item name" value={addForm.data.name}
                                onChange={(e) => addForm.setData('name', e.target.value)} />
                            {errorText(addForm.errors.name)}
                        </div>
                        <div>
                            <input className={inputClass} type="number" step="0.01" min="0" placeholder="Qty"
                                value={addForm.data.quantity}
                                onChange={(e) => addForm.setData('quantity', e.target.value)} />
                            {errorText(addForm.errors.quantity)}
                        </div>
                        <div>
                            <input className={inputClass} placeholder="Unit (kg, pcs)" value={addForm.data.unit}
                                onChange={(e) => addForm.setData('unit', e.target.value)} />
                            {errorText(addForm.errors.unit)}
                        </div>
                        <div>
                            <input className={inputClass} placeholder="Category" list="pantry-categories"
                                value={addForm.data.category}
                                onChange={(e) => addForm.setData('category', e.target.value)} />
                            {errorText(addForm.errors.category)}
                        </div>
                        <div>
                            <input className={inputClass} placeholder="Location" list="pantry-locations"
                                value={addForm.data.storage_location}
                                onChange={(e) => addForm.setData('storage_location', e.target.value)} />
                            {errorText(addForm.errors.storage_location)}
                        </div>
                        <div>
                            <input className={inputClass} type="date" title="Expiry date (optional)"
                                value={addForm.data.expiry_date}
                                onChange={(e) => addForm.setData('expiry_date', e.target.value)} />
                            {errorText(addForm.errors.expiry_date)}
                        </div>
                        <datalist id="pantry-categories">
                            {['Grains', 'Vegetables', 'Fruits', 'Dairy', 'Meat & Fish', 'Spices', 'Beverages', 'Snacks'].map((c) => (
                                <option key={c} value={c} />
                            ))}
                        </datalist>
                        <datalist id="pantry-locations">
                            {['Pantry shelf', 'Refrigerator', 'Freezer', 'Cupboard'].map((l) => (
                                <option key={l} value={l} />
                            ))}
                        </datalist>
                        <button type="submit" disabled={addForm.processing}
                            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 md:col-span-7">
                            Add to pantry
                        </button>
                    </form>

                    {/* Search */}
                    <form onSubmit={submitSearch} className="flex gap-2">
                        <input className={inputClass} placeholder="Search by name, category or location"
                            value={query} onChange={(e) => setQuery(e.target.value)} />
                        <button type="submit" className="rounded-md bg-gray-800 px-4 py-2 text-sm text-white">Search</button>
                        {search !== '' && (
                            <button type="button" onClick={clearSearch}
                                className="rounded-md border bg-white px-4 py-2 text-sm">Clear</button>
                        )}
                    </form>

                    {/* List */}
                    <div className="overflow-x-auto rounded-lg bg-white shadow">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-100 uppercase text-gray-600">
                                <tr>
                                    <th className="px-4 py-3">Item</th>
                                    <th className="px-4 py-3">Quantity</th>
                                    <th className="px-4 py-3">Category</th>
                                    <th className="px-4 py-3">Location</th>
                                    <th className="px-4 py-3">Expiry</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                                            {search !== '' || expiryFilter !== 'all'
                                                ? 'No items match this search or filter.'
                                                : 'Your pantry is empty. Add your first item above.'}
                                        </td>
                                    </tr>
                                )}
                                {items.map((item) =>
                                    editingId === item.id ? (
                                        <tr key={item.id} className="border-t bg-indigo-50 align-top">
                                            <td className="px-2 py-2">
                                                <input className={inputClass} value={editForm.data.name}
                                                    onChange={(e) => editForm.setData('name', e.target.value)} />
                                                {errorText(editForm.errors.name)}
                                            </td>
                                            <td className="px-2 py-2">
                                                <div className="flex gap-1">
                                                    <input className={inputClass} type="number" step="0.01" min="0"
                                                        value={editForm.data.quantity}
                                                        onChange={(e) => editForm.setData('quantity', e.target.value)} />
                                                    <input className={inputClass} placeholder="Unit" value={editForm.data.unit}
                                                        onChange={(e) => editForm.setData('unit', e.target.value)} />
                                                </div>
                                                {errorText(editForm.errors.quantity)}
                                            </td>
                                            <td className="px-2 py-2">
                                                <input className={inputClass} value={editForm.data.category}
                                                    onChange={(e) => editForm.setData('category', e.target.value)} />
                                                {errorText(editForm.errors.category)}
                                            </td>
                                            <td className="px-2 py-2">
                                                <input className={inputClass} value={editForm.data.storage_location}
                                                    onChange={(e) => editForm.setData('storage_location', e.target.value)} />
                                                {errorText(editForm.errors.storage_location)}
                                            </td>
                                            <td className="px-2 py-2">
                                                <input className={inputClass} type="date" value={editForm.data.expiry_date}
                                                    onChange={(e) => editForm.setData('expiry_date', e.target.value)} />
                                                {errorText(editForm.errors.expiry_date)}
                                            </td>
                                            <td className="whitespace-nowrap px-2 py-2 text-right">
                                                <button onClick={submitEdit} disabled={editForm.processing}
                                                    className="mr-3 text-indigo-600 hover:underline">Save</button>
                                                <button onClick={() => setEditingId(null)}
                                                    className="text-gray-600 hover:underline">Cancel</button>
                                            </td>
                                        </tr>
                                    ) : (
                                        <tr key={item.id} className={`border-t ${expiryStyles[item.expiry_status].row}`}>
                                            <td className="px-4 py-3 font-medium">{item.name}</td>
                                            <td className="px-4 py-3">{Number(item.quantity)} {item.unit}</td>
                                            <td className="px-4 py-3">{item.category}</td>
                                            <td className="px-4 py-3">{item.storage_location}</td>
                                            <td className="px-4 py-3">
                                                {item.expiry_date ? (
                                                    <>
                                                        <div>{formatDate(item.expiry_date)}</div>
                                                        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${expiryStyles[item.expiry_status].badge}`}>
                                                            {item.expiry_status === 'fresh' ? daysLabel(item.days_left) : expiryStyles[item.expiry_status].label}
                                                        </span>
                                                        {item.expiry_status !== 'fresh' && (
                                                            <div className="text-xs text-gray-600">{daysLabel(item.days_left)}</div>
                                                        )}
                                                    </>
                                                ) : (
                                                    <span className="text-gray-400">—</span>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right">
                                                <button onClick={() => startEdit(item)}
                                                    className="mr-3 text-indigo-600 hover:underline">Edit</button>
                                                <button onClick={() => removeItem(item)}
                                                    className="text-red-600 hover:underline">Remove</button>
                                            </td>
                                        </tr>
                                    ),
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
