import Modal from '@/Components/Modal';
import { Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import type { GroceryItem } from './Index';

export const categories = [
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
export const money = (cents: number) => '$' + (cents / 100).toFixed(2);
export function today() {
    const d = new Date();
    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, '0'),
        String(d.getDate()).padStart(2, '0'),
    ].join('-');
}
export interface Receipt {
    id: number;
    purchased_on: string;
    total_cents: number;
    items: {
        name: string;
        category: string;
        quantity: number;
        unit: string | null;
        estimated_cents: number | null;
        actual_cents: number;
    }[];
}
export const primary =
    'rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50';
const field =
    'min-w-0 w-full rounded-lg border-gray-300 text-sm focus:border-green-700 focus:ring-green-700';
export function GroceryTabs({ reports = false }: { reports?: boolean }) {
    const style = 'rounded-lg px-3 py-2 text-sm font-semibold ';
    const active = 'bg-green-700 text-white';
    const inactive = 'text-gray-600 hover:bg-white';
    return (
        <nav
            aria-label="Groceries"
            className="inline-flex rounded-xl bg-gray-100 p-1"
        >
            <Link
                className={style + (reports ? inactive : active)}
                aria-current={reports ? undefined : 'page'}
                href={route('checklist.index')}
            >
                Shopping Planner
            </Link>
            <Link
                className={style + (reports ? active : inactive)}
                aria-current={reports ? 'page' : undefined}
                href={route('checklist.reports', { date: today() })}
            >
                Spending Report
            </Link>
        </nav>
    );
}
type Props = { checked?: GroceryItem[]; receipt?: Receipt; period?: string };
export function PurchaseButton(props: Props) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button
                className={
                    props.receipt
                        ? 'text-sm font-semibold text-green-700 hover:underline'
                        : primary
                }
                onClick={() => setOpen(true)}
            >
                {props.receipt
                    ? 'Edit purchase'
                    : props.checked
                      ? 'Finish shopping'
                      : 'Record purchase'}
            </button>
            {open && <PurchaseForm {...props} close={() => setOpen(false)} />}
        </>
    );
}
const blank = {
    id: 0,
    name: '',
    category: 'Other',
    quantity: '1',
    unit: '',
    estimate: null as number | null,
    actual: '',
};
function PurchaseForm({
    checked,
    receipt,
    period,
    close,
}: Props & { close: () => void }) {
    const manual = !checked && !receipt;
    const initial: (typeof blank)[] = checked?.map((i) => ({
        ...blank,
        id: i.id,
        name: i.name,
        quantity: String(i.quantity),
        unit: i.unit ?? '',
        estimate:
            i.estimated_cost === null
                ? null
                : Math.round(i.estimated_cost * 100),
        actual: i.estimated_cost?.toFixed(2) ?? '',
    })) ??
        receipt?.items.map((i) => ({
            ...blank,
            name: i.name,
            quantity: String(i.quantity),
            unit: i.unit ?? '',
            estimate: i.estimated_cents,
            actual: (i.actual_cents / 100).toFixed(2),
        })) ?? [blank];
    const { data, setData, post, put, processing, errors } = useForm({
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        source: checked ? 'checklist' : 'manual',
        purchased_on: receipt?.purchased_on ?? today(),
        items: initial,
        period: period ?? 'month',
    });
    const total = data.items.reduce(
        (sum, item) => sum + Math.round(Number(item.actual) * 100),
        0,
    );
    const estimated = data.items.reduce(
        (sum, item) => sum + (item.estimate ?? 0),
        0,
    );
    return (
        <Modal show closeable={!processing} onClose={close}>
            <form
                className="space-y-5 p-5 sm:p-7"
                onSubmit={(e) => {
                    e.preventDefault();
                    const options = { onSuccess: () => close() };
                    if (receipt)
                        put(
                            route('checklist.purchases.update', receipt.id),
                            options,
                        );
                    else post(route('checklist.purchases.store'), options);
                }}
            >
                <h2 className="text-xl font-bold">
                    {receipt ? 'Edit purchase' : 'Record purchase'}
                </h2>
                <label className="block text-sm font-medium">
                    Purchase date
                    <input
                        type="date"
                        required
                        max={today()}
                        value={data.purchased_on}
                        onChange={(e) =>
                            setData('purchased_on', e.target.value)
                        }
                        className={field + ' mt-1'}
                    />
                </label>
                <p className="text-sm text-gray-600">
                    Enter the total paid for each line, including all units.{' '}
                    {checked &&
                        'Saving moves these checked items to your purchase history.'}
                </p>
                <div className="max-h-[45vh] divide-y overflow-y-auto px-1">
                    {data.items.map((item, i) => {
                        const change = (patch: Partial<typeof blank>) =>
                            setData(
                                'items',
                                data.items.map((row, j) =>
                                    i === j ? { ...row, ...patch } : row,
                                ),
                            );
                        return (
                            <div
                                key={i}
                                className="flex flex-wrap items-center gap-3 py-3"
                            >
                                {manual ? (
                                    <div className="grid w-full grid-cols-2 gap-2">
                                        <input
                                            required
                                            aria-label="Item name"
                                            placeholder="Item name"
                                            maxLength={255}
                                            value={item.name}
                                            onChange={(e) =>
                                                change({ name: e.target.value })
                                            }
                                            className={field}
                                        />
                                        <select
                                            aria-label="Category"
                                            value={item.category}
                                            className={field}
                                            onChange={(e) =>
                                                change({
                                                    category: e.target.value,
                                                })
                                            }
                                        >
                                            {categories.map((c) => (
                                                <option key={c}>{c}</option>
                                            ))}
                                        </select>
                                        <label className="text-xs">
                                            Quantity
                                            <input
                                                required
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                value={item.quantity}
                                                className={field}
                                                onChange={(e) =>
                                                    change({
                                                        quantity:
                                                            e.target.value,
                                                    })
                                                }
                                            />
                                        </label>
                                        <label className="text-xs">
                                            Unit
                                            <input
                                                className={field}
                                                placeholder="kg, pcs…"
                                                maxLength={50}
                                                value={item.unit}
                                                onChange={(e) =>
                                                    change({
                                                        unit: e.target.value,
                                                    })
                                                }
                                            />
                                        </label>
                                    </div>
                                ) : (
                                    <div className="min-w-0 flex-1 break-words">
                                        <strong>{item.name}</strong>
                                        <p className="text-xs text-gray-500">
                                            {item.quantity} {item.unit} ·{' '}
                                            {item.estimate === null
                                                ? 'No estimate'
                                                : 'Estimated ' +
                                                  money(item.estimate)}
                                        </p>
                                    </div>
                                )}
                                <label className="w-32 text-xs font-medium">
                                    Actual total ($)
                                    <input
                                        required
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        max="999999999.99"
                                        value={item.actual}
                                        className={field}
                                        onChange={(e) =>
                                            change({ actual: e.target.value })
                                        }
                                    />
                                </label>
                                {manual && data.items.length > 1 && (
                                    <button
                                        type="button"
                                        className="text-sm text-red-700"
                                        onClick={() =>
                                            setData(
                                                'items',
                                                data.items.filter(
                                                    (_, j) => j !== i,
                                                ),
                                            )
                                        }
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
                {manual && (
                    <button
                        type="button"
                        className="text-sm font-semibold text-green-700"
                        onClick={() => setData('items', [...data.items, blank])}
                    >
                        + Add item
                    </button>
                )}
                <div className="border-t pt-3 text-right">
                    {checked && (
                        <p className="text-sm text-gray-500">
                            Estimated {money(estimated)}{' '}
                            {data.items.some((i) => i.estimate === null) &&
                                '(priced items only)'}
                        </p>
                    )}
                    <strong>Actual total {money(total)}</strong>
                </div>
                {Object.values(errors).map((error, i) => (
                    <p key={i} role="alert" className="text-sm text-red-700">
                        {error}
                    </p>
                ))}
                <div className="flex justify-end gap-4">
                    <button type="button" disabled={processing} onClick={close}>
                        Cancel
                    </button>
                    <button disabled={processing} className={primary}>
                        {processing ? 'Saving…' : 'Save purchase'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
