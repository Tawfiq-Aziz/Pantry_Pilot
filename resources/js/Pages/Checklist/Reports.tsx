import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import {
    GroceryTabs,
    money,
    PurchaseButton,
    Receipt,
    today,
} from './Purchases';

interface Props {
    period: 'week' | 'month';
    start: string;
    next: string;
    previous: string;
    purchases: Receipt[];
}
const card = 'rounded-2xl bg-white p-5 shadow-sm sm:p-6';
const display = (
    date: string,
    options: Intl.DateTimeFormatOptions = {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    },
) => new Date(date + 'T12:00:00').toLocaleDateString('en-US', options);

export default function Reports({
    period,
    start,
    next,
    previous,
    purchases,
}: Props) {
    const weekly = period === 'week';
    const end = new Date(Date.parse(next) - 86400000)
        .toISOString()
        .slice(0, 10);
    const current = today();
    const anchor = current >= start && current <= end ? current : start;
    const url = (date: string, mode = period) =>
        route('checklist.reports', { period: mode, date });
    const buckets = Array.from(
        { length: weekly ? 7 : Math.ceil(Number(end.slice(-2)) / 7) },
        (_, i) => ({
            label: weekly
                ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]
                : i * 7 + 1 + '–' + Math.min(i * 7 + 7, Number(end.slice(-2))),
            value: 0,
        }),
    );
    const categories = new Map<string, number>();
    let total = 0,
        estimated = 0,
        matched = 0,
        count = 0;
    for (const receipt of purchases) {
        total += receipt.total_cents;
        const index =
            (Date.parse(receipt.purchased_on) - Date.parse(start)) / 86400000;
        buckets[Math.floor(index / (weekly ? 1 : 7))].value +=
            receipt.total_cents;
        for (const item of receipt.items) {
            categories.set(
                item.category,
                (categories.get(item.category) ?? 0) + item.actual_cents,
            );
            if (item.estimated_cents !== null) {
                estimated += item.estimated_cents;
                matched += item.actual_cents;
                count++;
            }
        }
    }
    const peak = Math.max(1, ...buckets.map((b) => b.value));
    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold text-gray-800">
                    Grocery spending
                </h2>
            }
        >
            <Head title="Spending Report" />
            <div className="min-h-screen bg-gray-50 py-8 text-slate-900">
                <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <GroceryTabs reports />
                        <PurchaseButton period={period} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                            <Link
                                className="p-2 text-green-700"
                                aria-label="Previous period"
                                href={url(previous)}
                            >
                                ←
                            </Link>
                            <h1 className="font-bold sm:text-xl">
                                {weekly
                                    ? display(start) + ' – ' + display(end)
                                    : display(start, {
                                          month: 'long',
                                          year: 'numeric',
                                      })}
                            </h1>
                            {next <= current && (
                                <Link
                                    className="p-2 text-green-700"
                                    aria-label="Next period"
                                    href={url(next)}
                                >
                                    →
                                </Link>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            {anchor !== current && (
                                <Link
                                    className="text-sm text-green-700"
                                    href={url(current)}
                                >
                                    Today
                                </Link>
                            )}
                            {(['week', 'month'] as const).map((mode) => (
                                <Link
                                    key={mode}
                                    aria-current={
                                        mode === period ? 'page' : undefined
                                    }
                                    className={
                                        'rounded-full px-4 py-2 text-sm font-semibold ' +
                                        (mode === period
                                            ? 'bg-green-100 text-green-900'
                                            : 'bg-white text-gray-600')
                                    }
                                    href={url(anchor, mode)}
                                >
                                    {mode === 'week' ? 'Weekly' : 'Monthly'}
                                </Link>
                            ))}
                        </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                        {[
                            ['Total spent', money(total)],
                            ['Shopping trips', purchases.length],
                            [
                                'Average per trip',
                                purchases.length
                                    ? money(
                                          Math.round(total / purchases.length),
                                      )
                                    : '—',
                            ],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className={
                                    card +
                                    ' flex items-center justify-between gap-2 sm:block'
                                }
                            >
                                <p className="text-sm text-gray-500">{label}</p>
                                <strong className="break-all text-xl sm:text-2xl">
                                    {value}
                                </strong>
                            </div>
                        ))}
                    </div>
                    {!purchases.length ? (
                        <section className={card + ' text-center'}>
                            <h2 className="font-semibold">
                                No purchases this {period}
                            </h2>
                            <p className="mt-2 text-sm text-gray-500">
                                Finish shopping on your checklist or record a
                                purchase here.
                            </p>
                        </section>
                    ) : (
                        <>
                            <div className="grid gap-5 lg:grid-cols-2">
                                <section className={card + ' min-w-0'}>
                                    <h2 className="font-bold">
                                        Spending by{' '}
                                        {weekly ? 'day' : 'date range'}
                                    </h2>
                                    <div className="mt-4 space-y-3">
                                        {buckets.map(({ label, value }) => (
                                            <div
                                                className="flex items-center gap-3 text-sm"
                                                key={label}
                                            >
                                                <span className="w-12">
                                                    {label}
                                                </span>
                                                <div className="h-3 flex-1 rounded-full bg-gray-100">
                                                    <div
                                                        className="h-full rounded-full bg-green-600"
                                                        style={{
                                                            width:
                                                                (100 * value) /
                                                                    peak +
                                                                '%',
                                                        }}
                                                    />
                                                </div>
                                                <span className="min-w-16 text-right tabular-nums">
                                                    {money(value)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                                <section className={card}>
                                    <h2 className="font-bold">
                                        Spending by category
                                    </h2>
                                    {Array.from(categories)
                                        .sort((a, b) => b[1] - a[1])
                                        .map(([name, cents]) => (
                                            <div
                                                className="mt-3 text-sm"
                                                key={name}
                                            >
                                                <div className="flex justify-between gap-2">
                                                    <span className="min-w-0 break-words">
                                                        {name}
                                                    </span>
                                                    <span>
                                                        {money(cents)} ·{' '}
                                                        {Math.round(
                                                            (cents * 100) /
                                                                (total || 1),
                                                        )}
                                                        %
                                                    </span>
                                                </div>
                                                <div className="mt-1 h-2 rounded-full bg-gray-100">
                                                    <div
                                                        className="h-full rounded-full bg-emerald-600"
                                                        style={{
                                                            width:
                                                                (cents * 100) /
                                                                    (total ||
                                                                        1) +
                                                                '%',
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                </section>
                            </div>
                            {count > 0 && (
                                <section className={card}>
                                    <h2 className="font-bold">
                                        Estimated vs. actual
                                    </h2>
                                    <p className="mt-2 text-sm">
                                        For {count}{' '}
                                        {count === 1 ? 'item' : 'items'} with
                                        estimates, you planned{' '}
                                        {money(estimated)} and spent{' '}
                                        {money(matched)}.{' '}
                                        <strong>
                                            {matched === estimated
                                                ? 'On estimate'
                                                : money(
                                                      Math.abs(
                                                          matched - estimated,
                                                      ),
                                                  ) +
                                                  (matched > estimated
                                                      ? ' over estimate'
                                                      : ' under estimate')}
                                        </strong>
                                    </p>
                                </section>
                            )}
                            <section className={card}>
                                <h2 className="mb-2 font-bold">
                                    Purchase history
                                </h2>
                                <div className="divide-y">
                                    {purchases.map((receipt) => (
                                        <details key={receipt.id}>
                                            <summary className="cursor-pointer py-4 text-sm">
                                                <strong className="float-right">
                                                    {money(receipt.total_cents)}
                                                </strong>
                                                {display(receipt.purchased_on)}{' '}
                                                · {receipt.items.length}{' '}
                                                {receipt.items.length === 1
                                                    ? 'item'
                                                    : 'items'}
                                            </summary>
                                            <ul className="space-y-2 rounded-xl bg-gray-50 p-4 text-sm">
                                                {receipt.items.map((row, i) => (
                                                    <li
                                                        key={i}
                                                        className="flex justify-between gap-3"
                                                    >
                                                        <div className="min-w-0 break-words">
                                                            {row.name} ·{' '}
                                                            {row.quantity}{' '}
                                                            {row.unit}
                                                            <p className="text-xs text-gray-500">
                                                                {row.category}
                                                                {row.estimated_cents !==
                                                                    null &&
                                                                    ' · Estimated ' +
                                                                        money(
                                                                            row.estimated_cents,
                                                                        )}
                                                            </p>
                                                        </div>
                                                        <strong>
                                                            {money(
                                                                row.actual_cents,
                                                            )}
                                                        </strong>
                                                    </li>
                                                ))}
                                            </ul>
                                            <div className="flex justify-end gap-5 py-3">
                                                <PurchaseButton
                                                    receipt={receipt}
                                                    period={period}
                                                />
                                                <button
                                                    className="text-sm text-red-700"
                                                    onClick={() => {
                                                        if (
                                                            confirm(
                                                                'Delete this purchase permanently? Items will not return to the checklist.',
                                                            )
                                                        )
                                                            router.delete(
                                                                route(
                                                                    'checklist.purchases.destroy',
                                                                    receipt.id,
                                                                ),
                                                                {
                                                                    preserveScroll: true,
                                                                },
                                                            );
                                                    }}
                                                >
                                                    Delete purchase
                                                </button>
                                            </div>
                                        </details>
                                    ))}
                                </div>
                            </section>
                        </>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
