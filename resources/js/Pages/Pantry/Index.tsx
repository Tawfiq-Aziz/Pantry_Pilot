import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEventHandler, useState } from 'react';

interface PantryItem {
    id: number;
    name: string;
    quantity: string | number;
    unit: string | null;
    category: string;
    storage_location: string;
}

interface Props {
    items: PantryItem[];
    search: string;
}

const inputClass =
    'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500';

export default function Index({ items, search }: Props) {
    const [query, setQuery] = useState(search ?? '');
    const [editingId, setEditingId] = useState<number | null>(null);

    const addForm = useForm({
        name: '',
        quantity: '1',
        unit: '',
        category: '',
        storage_location: '',
    });

    const editForm = useForm({
        name: '',
        quantity: '1',
        unit: '',
        category: '',
        storage_location: '',
    });

    const submitAdd: FormEventHandler = (e) => {
        e.preventDefault();
        addForm.post(route('pantry.store'), {
            preserveScroll: true,
            onSuccess: () => addForm.reset(),
        });
    };

    const submitSearch: FormEventHandler = (e) => {
        e.preventDefault();
        router.get(route('pantry.index'), { q: query }, { preserveState: true });
    };

    const clearSearch = () => {
        setQuery('');
        router.get(route('pantry.index'));
    };

    const startEdit = (item: PantryItem) => {
        editForm.setData({
            name: item.name,
            quantity: String(Number(item.quantity)),
            unit: item.unit ?? '',
            category: item.category,
            storage_location: item.storage_location,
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

    return (
        <AuthenticatedLayout
            header={<h2 className="text-xl font-semibold leading-tight text-gray-800">Pantry Inventory</h2>}
        >
            <Head title="Pantry Inventory" />

            <div className="py-8">
                <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {/* Add item */}
                    <form onSubmit={submitAdd} className="grid grid-cols-1 gap-3 rounded-lg bg-white p-4 shadow md:grid-cols-6">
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
                            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 md:col-span-6">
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
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                                            {search !== '' ? 'No items match your search.' : 'Your pantry is empty. Add your first item above.'}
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
                                            <td className="whitespace-nowrap px-2 py-2 text-right">
                                                <button onClick={submitEdit} disabled={editForm.processing}
                                                    className="mr-3 text-indigo-600 hover:underline">Save</button>
                                                <button onClick={() => setEditingId(null)}
                                                    className="text-gray-600 hover:underline">Cancel</button>
                                            </td>
                                        </tr>
                                    ) : (
                                        <tr key={item.id} className="border-t">
                                            <td className="px-4 py-3 font-medium">{item.name}</td>
                                            <td className="px-4 py-3">{Number(item.quantity)} {item.unit}</td>
                                            <td className="px-4 py-3">{item.category}</td>
                                            <td className="px-4 py-3">{item.storage_location}</td>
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
