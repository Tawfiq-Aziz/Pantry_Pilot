import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import { FormEvent, useEffect, useState } from 'react';

interface MealJournalEntry {
    id: number;
    meal_name: string;
    meal_date: string;
    notes: string | null;
    rating: number | null;
}

interface EntryForm {
    meal_name: string;
    meal_date: string;
    notes: string;
    rating: string;
}

interface ApiErrorResponse {
    message?: string;
    errors?: Record<string, string[]>;
}

const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500';

const today = () => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const emptyForm = (): EntryForm => ({
    meal_name: '',
    meal_date: today(),
    notes: '',
    rating: '',
});

const getErrorMessage = (error: unknown, fallback: string) =>
    axios.isAxiosError<ApiErrorResponse>(error)
        ? (error.response?.data?.message ?? fallback)
        : fallback;

const getValidationErrors = (error: unknown) =>
    axios.isAxiosError<ApiErrorResponse>(error)
        ? (error.response?.data?.errors ?? {})
        : {};

const formatDate = (date: string) =>
    new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

export default function Index() {
    const [entries, setEntries] = useState<MealJournalEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [pageError, setPageError] = useState<string | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState<EntryForm>(emptyForm);
    const [formError, setFormError] = useState<string | null>(null);
    const [validationErrors, setValidationErrors] = useState<
        Record<string, string[]>
    >({});
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const fetchEntries = async () => {
        setLoading(true);
        setPageError(null);

        try {
            const response =
                await axios.get<MealJournalEntry[]>('/api/meal-journal');
            setEntries(response.data);
        } catch (error) {
            setPageError(
                getErrorMessage(
                    error,
                    'Could not load your meal journal. Please try again.',
                ),
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void fetchEntries();
    }, []);

    const clearFormErrors = () => {
        setFormError(null);
        setValidationErrors({});
    };

    const openAddForm = () => {
        setEditingId(null);
        setForm(emptyForm());
        clearFormErrors();
        setShowForm(true);
    };

    const openEditForm = (entry: MealJournalEntry) => {
        setEditingId(entry.id);
        setForm({
            meal_name: entry.meal_name,
            meal_date: entry.meal_date.slice(0, 10),
            notes: entry.notes ?? '',
            rating: entry.rating === null ? '' : String(entry.rating),
        });
        clearFormErrors();
        setShowForm(true);
    };

    const closeForm = () => {
        if (saving) return;
        setShowForm(false);
        clearFormErrors();
    };

    const saveEntry = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        clearFormErrors();
        setSaving(true);

        const payload = {
            meal_name: form.meal_name.trim(),
            meal_date: form.meal_date,
            notes: form.notes.trim() || null,
            rating: form.rating === '' ? null : Number(form.rating),
        };

        try {
            if (editingId === null) {
                await axios.post('/api/meal-journal', payload);
            } else {
                await axios.put(`/api/meal-journal/${editingId}`, payload);
            }

            setShowForm(false);
            setEditingId(null);
            await fetchEntries();
        } catch (error) {
            const errors = getValidationErrors(error);
            setValidationErrors(errors);
            setFormError(
                Object.keys(errors).length > 0
                    ? null
                    : getErrorMessage(
                          error,
                          'Unable to save this meal. Please try again.',
                      ),
            );
        } finally {
            setSaving(false);
        }
    };

    const deleteEntry = async (entry: MealJournalEntry) => {
        if (!window.confirm(`Delete “${entry.meal_name}” from your journal?`))
            return;

        setDeletingId(entry.id);
        setPageError(null);

        try {
            await axios.delete(`/api/meal-journal/${entry.id}`);
            await fetchEntries();
        } catch (error) {
            setPageError(
                getErrorMessage(
                    error,
                    'Unable to delete this meal. Please try again.',
                ),
            );
        } finally {
            setDeletingId(null);
        }
    };

    const fieldError = (field: keyof EntryForm) => {
        const message = validationErrors[field]?.[0];
        return message ? (
            <p className="mt-1 text-sm text-red-600">{message}</p>
        ) : null;
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Meal Journal
                </h2>
            }
        >
            <Head title="Meal Journal - PantryPilot" />

            <div className="min-h-screen bg-gray-50 py-8">
                <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">
                                Your meals
                            </h1>
                            <p className="mt-1 text-gray-500">
                                Keep a personal record of what you eat and how
                                you rate it.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={openAddForm}
                            className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                        >
                            Add meal
                        </button>
                    </div>

                    {pageError && (
                        <div
                            role="alert"
                            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                        >
                            {pageError}
                            <button
                                type="button"
                                onClick={() => void fetchEntries()}
                                className="ml-2 font-semibold underline"
                            >
                                Retry
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <p
                            role="status"
                            className="rounded-lg bg-white p-8 text-center text-gray-500 shadow-sm"
                        >
                            Loading your meals...
                        </p>
                    ) : entries.length === 0 ? (
                        <div className="rounded-lg bg-white px-6 py-14 text-center shadow-sm">
                            <h2 className="text-lg font-semibold text-gray-800">
                                Your journal is empty
                            </h2>
                            <p className="mt-2 text-sm text-gray-500">
                                Add your first meal to start keeping track.
                            </p>
                            <button
                                type="button"
                                onClick={openAddForm}
                                className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
                            >
                                Add your first meal
                            </button>
                        </div>
                    ) : (
                        <section
                            aria-label="Meal journal entries"
                            className="space-y-3"
                        >
                            {entries.map((entry) => (
                                <article
                                    key={entry.id}
                                    className="rounded-lg bg-white p-5 shadow-sm"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-4">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                <h2 className="break-words text-lg font-semibold text-gray-900">
                                                    {entry.meal_name}
                                                </h2>
                                                <time
                                                    dateTime={entry.meal_date.slice(
                                                        0,
                                                        10,
                                                    )}
                                                    className="text-sm text-gray-500"
                                                >
                                                    {formatDate(
                                                        entry.meal_date,
                                                    )}
                                                </time>
                                            </div>
                                            {entry.rating !== null && (
                                                <p
                                                    className="mt-2 text-sm text-amber-600"
                                                    aria-label={`Rated ${entry.rating} out of 5`}
                                                >
                                                    <span aria-hidden="true">
                                                        {'★'.repeat(
                                                            entry.rating,
                                                        )}
                                                        {'☆'.repeat(
                                                            5 - entry.rating,
                                                        )}
                                                    </span>
                                                    <span className="ml-2 text-gray-500">
                                                        {entry.rating}/5
                                                    </span>
                                                </p>
                                            )}
                                            {entry.notes && (
                                                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">
                                                    {entry.notes}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex shrink-0 gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openEditForm(entry)
                                                }
                                                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void deleteEntry(entry)
                                                }
                                                disabled={
                                                    deletingId === entry.id
                                                }
                                                className="rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                {deletingId === entry.id
                                                    ? 'Deleting...'
                                                    : 'Delete'}
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </section>
                    )}
                </div>
            </div>

            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
                    <form
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="meal-form-title"
                        onSubmit={saveEntry}
                        className="my-8 w-full max-w-xl space-y-4 rounded-lg bg-white p-6 shadow-xl"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2
                                    id="meal-form-title"
                                    className="text-xl font-bold text-gray-800"
                                >
                                    {editingId === null
                                        ? 'Add a meal'
                                        : 'Edit meal'}
                                </h2>
                                <p className="mt-1 text-sm text-gray-500">
                                    Record the meal details for your journal.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeForm}
                                disabled={saving}
                                aria-label="Close form"
                                className="rounded-md px-2 py-1 text-xl leading-none text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                            >
                                &times;
                            </button>
                        </div>

                        {formError && (
                            <p
                                role="alert"
                                className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800"
                            >
                                {formError}
                            </p>
                        )}

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <label
                                    htmlFor="meal_name"
                                    className="mb-1 block text-sm font-medium text-gray-700"
                                >
                                    Meal name
                                </label>
                                <input
                                    id="meal_name"
                                    type="text"
                                    required
                                    maxLength={255}
                                    autoFocus
                                    value={form.meal_name}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            meal_name: event.target.value,
                                        })
                                    }
                                    aria-invalid={Boolean(
                                        validationErrors.meal_name,
                                    )}
                                    aria-describedby={
                                        validationErrors.meal_name
                                            ? 'meal-name-error'
                                            : undefined
                                    }
                                    className={inputClass}
                                    placeholder="e.g. Vegetable curry"
                                />
                                {validationErrors.meal_name?.[0] && (
                                    <p
                                        id="meal-name-error"
                                        className="mt-1 text-sm text-red-600"
                                    >
                                        {validationErrors.meal_name[0]}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="meal_date"
                                    className="mb-1 block text-sm font-medium text-gray-700"
                                >
                                    Date
                                </label>
                                <input
                                    id="meal_date"
                                    type="date"
                                    required
                                    value={form.meal_date}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            meal_date: event.target.value,
                                        })
                                    }
                                    aria-invalid={Boolean(
                                        validationErrors.meal_date,
                                    )}
                                    className={inputClass}
                                />
                                {fieldError('meal_date')}
                            </div>

                            <div>
                                <label
                                    htmlFor="rating"
                                    className="mb-1 block text-sm font-medium text-gray-700"
                                >
                                    Rating
                                </label>
                                <select
                                    id="rating"
                                    value={form.rating}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            rating: event.target.value,
                                        })
                                    }
                                    aria-invalid={Boolean(
                                        validationErrors.rating,
                                    )}
                                    className={inputClass}
                                >
                                    <option value="">Not rated</option>
                                    {[1, 2, 3, 4, 5].map((rating) => (
                                        <option key={rating} value={rating}>
                                            {rating} / 5
                                        </option>
                                    ))}
                                </select>
                                {fieldError('rating')}
                            </div>

                            <div className="sm:col-span-2">
                                <label
                                    htmlFor="notes"
                                    className="mb-1 block text-sm font-medium text-gray-700"
                                >
                                    Notes
                                </label>
                                <textarea
                                    id="notes"
                                    rows={4}
                                    value={form.notes}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            notes: event.target.value,
                                        })
                                    }
                                    aria-invalid={Boolean(
                                        validationErrors.notes,
                                    )}
                                    className={inputClass}
                                    placeholder="Ingredients, how it tasted, or anything else to remember..."
                                />
                                {fieldError('notes')}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                            <button
                                type="button"
                                onClick={closeForm}
                                disabled={saving}
                                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {saving ? 'Saving...' : 'Save meal'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
