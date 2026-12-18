import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { Link } from '@inertiajs/react';

const groups = [
    {
        title: 'Kitchen',
        links: [
            [
                'Watchlist',
                'watchlist.index',
                'M5 21V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v17l-7-5-7 5Z',
            ],
            [
                'Barcode',
                'barcode.index',
                'M2 7V3h4m12 0h4v4m0 10v4h-4M6 21H2v-4M5 7v10M9 7v10m3-10v10m4-10v10m3-10v10',
            ],
            [
                'Serving Calculator',
                'serving-calculator',
                'M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM6 5h12v4H6zM7 13h.5m4.3 0h.5m4.3 0h.5M7 17h.5m4.3 0h.5m4.3 0h.5',
            ],
            [
                'Cooking Timer',
                'cooking-timer',
                'M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9 1h6m-3 0v3m6 2 2-2m-8 4v5l2 1',
            ],
        ],
    },
    {
        title: 'Meals & Recipes',
        links: [
            [
                'Meal Journal',
                'meal-journal.page',
                'M12 6Q7 2 1.5 5v15Q7 17 12 21q5-4 10.5-1V5Q17 2 12 6v15',
            ],
            [
                'Cuisine Explorer',
                'recipes.cuisine',
                'M6 15a5 5 0 1 1 1-10 5.5 5.5 0 0 1 10 0 5 5 0 1 1 1 10v6H6v-6Z',
            ],
            [
                'Personal Recipe Book',
                'recipes.book',
                'M6 2h15v20H6a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Zm0 0v20M9 7v3q1.5 2 3 0V7m-1.5 4v5M17 7q-3 2-2 5h2m0-5v9',
            ],
        ],
    },
] as const;

export default function MoreNavigation({ mobile }: { mobile: boolean }) {
    const active = groups.some((group) =>
        group.links.some(([, name]) => route().current(name)),
    );
    return (
        <Popover className={mobile ? '' : 'relative flex'}>
            {({ open, close }) => (
                <>
                    <PopoverButton
                        className={`flex items-center gap-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green-700 ${mobile ? 'w-full px-4 py-3 text-base' : 'border-b-[3px] px-1 pt-1'} ${open || active ? 'border-green-600 text-green-700' : 'border-transparent text-slate-800 hover:text-green-700'}`}
                    >
                        More
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 16 16"
                            className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <path d="m4 6 4 4 4-4" />
                        </svg>
                    </PopoverButton>
                    <PopoverPanel
                        transition
                        className={`grid bg-white text-slate-900 transition duration-150 data-[closed]:opacity-0 motion-reduce:transition-none sm:grid-cols-2 sm:divide-x sm:divide-gray-200 ${mobile ? 'mx-2 gap-y-4 pb-3' : 'absolute -right-44 top-full xl:-right-64 z-50 mt-2 max-h-[calc(100dvh-5rem)] w-[36rem] overflow-y-auto rounded-2xl border border-gray-100 py-5 shadow-xl data-[closed]:-translate-y-1'}`}
                    >
                        {groups.map((group) => (
                            <section key={group.title} className="px-2 sm:px-4">
                                <h3 className="mb-2 px-3 text-xs font-bold uppercase tracking-widest text-slate-600">
                                    {group.title}
                                </h3>
                                {group.links.map(([label, name, path]) => {
                                    const current = route().current(name);
                                    return (
                                        <Link
                                            key={name}
                                            href={route(name)}
                                            onClick={() => close()}
                                            aria-current={
                                                current ? 'page' : undefined
                                            }
                                            className={`flex items-center gap-4 rounded-xl px-3 py-3 text-sm font-semibold transition hover:bg-emerald-50 focus-visible:outline-green-700 ${current ? 'bg-emerald-50' : ''}`}
                                        >
                                            <svg
                                                aria-hidden="true"
                                                className={`h-6 w-6 shrink-0 ${current ? 'text-green-700' : ''}`}
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                                strokeWidth="1.6"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <path d={path} />
                                            </svg>
                                            {label}
                                        </Link>
                                    );
                                })}
                            </section>
                        ))}
                    </PopoverPanel>
                </>
            )}
        </Popover>
    );
}
