import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

interface Product {
    code: string;
    name: string | null;
    brands: string[];
    quantity: string | null;
    categories: string[];
    image: string | null;
    url: string;
}

interface BarcodeProps {
    barcode: string;
    product: Product | null;
    error: string | null;
}

const EXAMPLES = [
    { label: 'Nutella', code: '3017624010701' },
    { label: 'Coca-Cola', code: '5449000000996' },
];

export default function Index({ barcode, product, error }: BarcodeProps) {
    const { data, setData, get, processing, errors } = useForm({
        barcode: barcode || '',
    });

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        get(route('barcode.lookup'), { preserveScroll: true });
    };

    const lookUp = (code: string) => {
        setData('barcode', code);
        get(route('barcode.lookup', { barcode: code }), {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold text-gray-800">
                    Barcode Product Lookup
                </h2>
            }
        >
            <Head title="Barcode Lookup" />

            <div className="min-h-screen bg-gray-50 py-12">
                <div className="mx-auto max-w-5xl px-6">
                    {/* Page Heading */}
                    <div className="mb-10 text-center">
                        <h1 className="text-4xl font-bold text-gray-900">
                            Look Up a Product by Barcode
                        </h1>
                        <p className="mt-3 text-gray-600">
                            Enter the number under a product's barcode to see
                            its name, brand, and picture from Open Food Facts.
                        </p>
                    </div>

                    {/* Search Form */}
                    <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-sm">
                        <form onSubmit={handleSearch}>
                            <label
                                htmlFor="barcode"
                                className="mb-2 block font-medium text-gray-700"
                            >
                                Barcode
                            </label>

                            <div className="flex flex-col gap-3 sm:flex-row">
                                <input
                                    id="barcode"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="off"
                                    value={data.barcode}
                                    onChange={(e) =>
                                        setData('barcode', e.target.value)
                                    }
                                    placeholder="Example: 3017624010701"
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-green-600 focus:outline-none focus:ring-green-600"
                                />

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="shrink-0 rounded-lg bg-green-700 px-6 py-3 font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {processing ? 'Searching...' : 'Look Up'}
                                </button>
                            </div>

                            {errors.barcode && (
                                <p className="mt-2 text-sm text-red-600">
                                    {errors.barcode}
                                </p>
                            )}

                            <p className="mt-4 text-sm text-gray-500">
                                Try an example:{' '}
                                {EXAMPLES.map((example, index) => (
                                    <span key={example.code}>
                                        {index > 0 && ' · '}
                                        <button
                                            type="button"
                                            onClick={() => lookUp(example.code)}
                                            className="font-medium text-green-700 hover:underline"
                                        >
                                            {example.label}
                                        </button>
                                    </span>
                                ))}
                            </p>
                        </form>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="mx-auto mt-8 max-w-2xl rounded-lg border border-red-200 bg-red-50 p-4 text-center text-red-700">
                            {error}
                        </div>
                    )}

                    {/* Product Result */}
                    {product && (
                        <div className="mx-auto mt-10 max-w-3xl overflow-hidden rounded-2xl bg-white shadow-sm sm:flex">
                            <div className="flex items-center justify-center bg-gray-100 p-6 sm:w-64 sm:shrink-0">
                                {product.image ? (
                                    <img
                                        src={product.image}
                                        alt={product.name ?? 'Product image'}
                                        className="max-h-60 w-auto object-contain"
                                    />
                                ) : (
                                    <div className="flex h-48 w-full flex-col items-center justify-center text-gray-400">
                                        <span className="text-5xl">📦</span>
                                        <span className="mt-2 text-sm">
                                            No image available
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="flex-1 p-7">
                                <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
                                    Barcode {product.code}
                                </p>

                                <h3 className="mt-2 text-2xl font-bold text-gray-900">
                                    {product.name ?? 'Unnamed product'}
                                </h3>

                                <dl className="mt-5 space-y-3 text-sm">
                                    <div>
                                        <dt className="font-medium text-gray-500">
                                            Brand
                                        </dt>
                                        <dd className="mt-1 text-gray-900">
                                            {product.brands.length > 0
                                                ? product.brands.join(', ')
                                                : 'Not listed'}
                                        </dd>
                                    </div>

                                    {product.quantity && (
                                        <div>
                                            <dt className="font-medium text-gray-500">
                                                Quantity
                                            </dt>
                                            <dd className="mt-1 text-gray-900">
                                                {product.quantity}
                                            </dd>
                                        </div>
                                    )}

                                    {product.categories.length > 0 && (
                                        <div>
                                            <dt className="font-medium text-gray-500">
                                                Categories
                                            </dt>
                                            <dd className="mt-2 flex flex-wrap gap-2">
                                                {product.categories.map(
                                                    (category) => (
                                                        <span
                                                            key={category}
                                                            className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-800"
                                                        >
                                                            {category}
                                                        </span>
                                                    ),
                                                )}
                                            </dd>
                                        </div>
                                    )}
                                </dl>

                                <a
                                    href={product.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-6 inline-block font-semibold text-green-700 hover:underline"
                                >
                                    View on Open Food Facts →
                                </a>
                            </div>
                        </div>
                    )}

                    <p className="mt-12 text-center text-xs text-gray-400">
                        Product data from Open Food Facts, available under the
                        Open Database License.
                    </p>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
