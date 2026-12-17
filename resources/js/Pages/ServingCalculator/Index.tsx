import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

interface Ingredient {
    id: number;
    name: string;
    quantity: string;
    unit: string;
}

const inputClass =
    'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-green-600 focus:ring-green-600';

const formatQuantity = (quantity: number) =>
    Number(quantity.toFixed(3)).toLocaleString();

export default function Index() {
    const [sourceServings, setSourceServings] = useState('4');
    const [targetServings, setTargetServings] = useState('4');
    const [ingredients, setIngredients] = useState<Ingredient[]>([]);
    const [calculated, setCalculated] = useState(false);
    const [formError, setFormError] = useState('');

    const updateIngredient = (
        id: number,
        field: keyof Omit<Ingredient, 'id'>,
        value: string,
    ) => {
        setIngredients((current) =>
            current.map((ingredient) =>
                ingredient.id === id
                    ? { ...ingredient, [field]: value }
                    : ingredient,
            ),
        );
        setCalculated(false);
        setFormError('');
    };

    const addIngredient = () => {
        setIngredients((current) => [
            ...current,
            { id: Date.now(), name: '', quantity: '', unit: '' },
        ]);
        setCalculated(false);
        setFormError('');
    };

    const calculate = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const base = Number(sourceServings);
        const target = Number(targetServings);
        const validIngredients =
            ingredients.length > 0 &&
            ingredients.every(
                (ingredient) =>
                    ingredient.name.trim() !== '' &&
                    Number.isFinite(Number(ingredient.quantity)) &&
                    Number(ingredient.quantity) > 0,
            );

        if (
            !Number.isFinite(base) ||
            !Number.isFinite(target) ||
            base < 1 ||
            target < 1 ||
            base > 100 ||
            target > 100 ||
            !validIngredients
        ) {
            setCalculated(false);
            setFormError(
                'Enter servings from 1 to 100 and complete each ingredient with a positive quantity.',
            );
            return;
        }

        setFormError('');
        setCalculated(true);
    };

    const multiplier = Number(targetServings) / Number(sourceServings);

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Serving Calculator
                </h2>
            }
        >
            <Head title="Serving Calculator - PantryPilot" />

            <div className="min-h-screen bg-gray-50 py-8">
                <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-wide text-green-700">
                            F07 · Recipe scaling
                        </p>
                        <h1 className="mt-1 text-3xl font-bold text-gray-900">
                            Serving Calculator
                        </h1>
                        <p className="mt-2 text-gray-600">
                            Scale ingredient quantities to match the number of
                            portions you need.
                        </p>
                    </div>

                    {formError && (
                        <div
                            role="alert"
                            className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                        >
                            {formError}
                        </div>
                    )}

                    <form onSubmit={calculate} className="space-y-6">
                        <section className="rounded-md border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                            <h2 className="text-lg font-semibold text-gray-900">
                                Portions
                            </h2>
                            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                <label className="block text-sm font-medium text-gray-700">
                                    Original servings
                                    <input
                                        type="number"
                                        min="1"
                                        max="100"
                                        step="1"
                                        required
                                        value={sourceServings}
                                        onChange={(event) => {
                                            setSourceServings(
                                                event.target.value,
                                            );
                                            setCalculated(false);
                                            setFormError('');
                                        }}
                                        className={`${inputClass} mt-1`}
                                    />
                                </label>
                                <label className="block text-sm font-medium text-gray-700">
                                    Servings needed
                                    <input
                                        type="number"
                                        min="1"
                                        max="100"
                                        step="1"
                                        required
                                        value={targetServings}
                                        onChange={(event) => {
                                            setTargetServings(
                                                event.target.value,
                                            );
                                            setCalculated(false);
                                            setFormError('');
                                        }}
                                        className={`${inputClass} mt-1`}
                                    />
                                </label>
                            </div>
                            <p
                                className="mt-3 text-sm text-gray-500"
                                aria-live="polite"
                            >
                                Scale factor:{' '}
                                {Number.isFinite(multiplier)
                                    ? formatQuantity(multiplier)
                                    : '—'}
                                ×
                            </p>
                        </section>

                        <section className="rounded-md border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-semibold text-gray-900">
                                        Ingredients
                                    </h2>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Add each amount from the original
                                        recipe.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={addIngredient}
                                    className="rounded-md border border-green-700 px-3 py-2 text-sm font-semibold text-green-800 hover:bg-green-50 focus:outline-none focus:ring-2 focus:ring-green-600"
                                >
                                    Add ingredient
                                </button>
                            </div>

                            {ingredients.length === 0 ? (
                                <p className="mt-5 rounded-md bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
                                    No ingredients added yet.
                                </p>
                            ) : (
                                <div className="mt-5 space-y-3">
                                    {ingredients.map((ingredient, index) => (
                                        <div
                                            key={ingredient.id}
                                            className="grid gap-3 border-b border-gray-100 pb-3 last:border-0 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
                                        >
                                            <label className="block text-sm font-medium text-gray-700">
                                                Ingredient
                                                <input
                                                    type="text"
                                                    maxLength={100}
                                                    required
                                                    value={ingredient.name}
                                                    onChange={(event) =>
                                                        updateIngredient(
                                                            ingredient.id,
                                                            'name',
                                                            event.target.value,
                                                        )
                                                    }
                                                    placeholder="e.g. flour"
                                                    className={`${inputClass} mt-1`}
                                                />
                                            </label>
                                            <label className="block text-sm font-medium text-gray-700">
                                                Amount
                                                <input
                                                    type="number"
                                                    min="0.001"
                                                    max="100000"
                                                    step="any"
                                                    required
                                                    value={ingredient.quantity}
                                                    onChange={(event) =>
                                                        updateIngredient(
                                                            ingredient.id,
                                                            'quantity',
                                                            event.target.value,
                                                        )
                                                    }
                                                    placeholder="e.g. 2"
                                                    className={`${inputClass} mt-1`}
                                                />
                                            </label>
                                            <label className="block text-sm font-medium text-gray-700">
                                                Unit
                                                <input
                                                    type="text"
                                                    maxLength={30}
                                                    value={ingredient.unit}
                                                    onChange={(event) =>
                                                        updateIngredient(
                                                            ingredient.id,
                                                            'unit',
                                                            event.target.value,
                                                        )
                                                    }
                                                    placeholder="cups, g..."
                                                    className={`${inputClass} mt-1`}
                                                />
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIngredients((current) =>
                                                        current.filter(
                                                            (item) =>
                                                                item.id !==
                                                                ingredient.id,
                                                        ),
                                                    );
                                                    setCalculated(false);
                                                }}
                                                aria-label={`Remove ingredient ${index + 1}`}
                                                className="rounded-md px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={ingredients.length === 0}
                                className="mt-5 rounded-md bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Calculate quantities
                            </button>
                        </section>
                    </form>

                    {calculated && (
                        <section
                            aria-live="polite"
                            className="rounded-md border border-green-200 bg-green-50 p-5 sm:p-6"
                        >
                            <h2 className="text-lg font-semibold text-green-950">
                                Scaled for {targetServings} servings
                            </h2>
                            <ul className="mt-4 divide-y divide-green-200">
                                {ingredients.map((ingredient) => (
                                    <li
                                        key={ingredient.id}
                                        className="flex flex-wrap justify-between gap-2 py-3 text-gray-800"
                                    >
                                        <span>{ingredient.name}</span>
                                        <span className="font-semibold tabular-nums">
                                            {formatQuantity(
                                                Number(ingredient.quantity) *
                                                    multiplier,
                                            )}{' '}
                                            {ingredient.unit}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
