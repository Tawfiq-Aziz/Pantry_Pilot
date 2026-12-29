import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import React, { useEffect, useState } from 'react';
import axios from 'axios';

interface Meal {
    id: number;
    meal_date: string;
    meal_type: string;
    meal_name: string;
    notes: string | null;
}

const mealTypes = ['Breakfast', 'Lunch', 'Dinner'];

export default function Index() {
    return (
        <AuthenticatedLayout>
            <Head title="Meal Calendar" />
            <MealCalendar />
        </AuthenticatedLayout>
    );
}

function MealCalendar() {
    const [meals, setMeals] = useState<Meal[]>([]);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);

    const [form, setForm] = useState({
        meal_date: '',
        meal_type: 'Breakfast',
        meal_name: '',
        notes: '',
    });

    const fetchMeals = async () => {
        try {
            setLoading(true);
            const response = await axios.get('/api/meal-calendar');
            setMeals(response.data);
        } catch (error) {
            console.error('Unable to load meals:', error);
            alert('Could not load meals. Please refresh the page.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMeals();
    }, []);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const dateString = (day: number) =>
        `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    const openAddForm = (date: string) => {
        setEditingId(null);
        setForm({
            meal_date: date,
            meal_type: 'Breakfast',
            meal_name: '',
            notes: '',
        });
        setShowForm(true);
    };

    const openEditForm = (meal: Meal) => {
        setEditingId(meal.id);
        setForm({
            meal_date: meal.meal_date.substring(0, 10),
            meal_type: meal.meal_type,
            meal_name: meal.meal_name,
            notes: meal.notes || '',
        });
        setShowForm(true);
    };

    const saveMeal = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            if (editingId) {
                await axios.put(`/api/meal-calendar/${editingId}`, form);
            } else {
                await axios.post('/api/meal-calendar', form);
            }

            setShowForm(false);
            setEditingId(null);
            await fetchMeals();
        } catch (error) {
            console.error('Save failed:', error);
            alert('Unable to save meal. Please check your input.');
        }
    };

    const deleteMeal = async (id: number) => {
        if (!window.confirm('Are you sure you want to delete this meal?')) {
            return;
        }

        try {
            await axios.delete(`/api/meal-calendar/${id}`);
            await fetchMeals();
        } catch (error) {
            console.error('Delete failed:', error);
            alert('Unable to delete meal.');
        }
    };

    const changeMonth = (direction: number) => {
        setCurrentDate(new Date(year, month + direction, 1));
    };

    const monthName = currentDate.toLocaleString('en-US', {
        month: 'long',
        year: 'numeric',
    });

    const getMeals = (date: string) =>
        meals.filter(m => m.meal_date.substring(0, 10) === date);

    return (
        <div className="min-h-screen bg-gray-50 p-4 md:p-8">
            <div className="mx-auto max-w-7xl">

                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">
                            Meal Calendar
                        </h1>
                        <p className="mt-1 text-gray-500">
                            Plan and organize your daily meals.
                        </p>
                    </div>

                    <button
                        onClick={() => openAddForm(
                            new Date().toISOString().substring(0, 10)
                        )}
                        className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
                    >
                        + Add Meal
                    </button>
                </div>

                <div className="mb-5 flex items-center justify-between rounded-xl bg-white p-4 shadow-sm">
                    <button
                        onClick={() => changeMonth(-1)}
                        className="rounded-lg border px-4 py-2 hover:bg-gray-100"
                    >
                        ← Previous
                    </button>

                    <h2 className="text-xl font-bold text-gray-800">
                        {monthName}
                    </h2>

                    <button
                        onClick={() => changeMonth(1)}
                        className="rounded-lg border px-4 py-2 hover:bg-gray-100"
                    >
                        Next →
                    </button>
                </div>

                <div className="overflow-hidden rounded-xl bg-white shadow-sm">
                    <div className="grid grid-cols-7 bg-gray-100">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                            <div
                                key={day}
                                className="p-3 text-center text-sm font-semibold text-gray-600"
                            >
                                {day}
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-7">
                        {Array.from({ length: firstDay }).map((_, i) => (
                            <div key={`empty-${i}`} className="min-h-32 border p-2 bg-gray-50" />
                        ))}

                        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                            const date = dateString(day);
                            const dayMeals = getMeals(date);

                            return (
                                <div
                                    key={day}
                                    className="min-h-32 border border-gray-100 p-2 hover:bg-indigo-50"
                                >
                                    <div className="mb-2 flex items-center justify-between">
                                        <span className="font-semibold text-gray-700">
                                            {day}
                                        </span>
                                        <button
                                            onClick={() => openAddForm(date)}
                                            className="text-lg text-indigo-600 hover:text-indigo-800"
                                            title="Add meal"
                                        >
                                            +
                                        </button>
                                    </div>

                                    <div className="space-y-1">
                                        {dayMeals.map(meal => (
                                            <div
                                                key={meal.id}
                                                className="rounded bg-indigo-100 p-1 text-xs text-indigo-800"
                                            >
                                                <div className="font-semibold">
                                                    {meal.meal_type}
                                                </div>
                                                <div className="break-words">
                                                    {meal.meal_name}
                                                </div>

                                                <div className="mt-1 flex gap-2">
                                                    <button
                                                        onClick={() => openEditForm(meal)}
                                                        className="underline"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        onClick={() => deleteMeal(meal.id)}
                                                        className="text-red-600 underline"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {loading && (
                    <p className="mt-4 text-center text-gray-500">
                        Loading meals...
                    </p>
                )}

                {showForm && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                        <form
                            onSubmit={saveMeal}
                            className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-xl"
                        >
                            <h2 className="text-xl font-bold text-gray-800">
                                {editingId ? 'Edit Meal' : 'Add New Meal'}
                            </h2>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Meal Date
                                </label>
                                <input
                                    type="date"
                                    required
                                    value={form.meal_date}
                                    onChange={e => setForm({
                                        ...form,
                                        meal_date: e.target.value,
                                    })}
                                    className="w-full rounded-lg border p-3"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Meal Type
                                </label>
                                <select
                                    value={form.meal_type}
                                    onChange={e => setForm({
                                        ...form,
                                        meal_type: e.target.value,
                                    })}
                                    className="w-full rounded-lg border p-3"
                                >
                                    {mealTypes.map(type => (
                                        <option key={type} value={type}>
                                            {type}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Meal Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.meal_name}
                                    onChange={e => setForm({
                                        ...form,
                                        meal_name: e.target.value,
                                    })}
                                    placeholder="e.g. Chicken Biryani"
                                    className="w-full rounded-lg border p-3"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Notes
                                </label>
                                <textarea
                                    value={form.notes}
                                    onChange={e => setForm({
                                        ...form,
                                        notes: e.target.value,
                                    })}
                                    placeholder="Additional details..."
                                    className="w-full rounded-lg border p-3"
                                    rows={3}
                                />
                            </div>

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="rounded-lg border px-4 py-2"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="rounded-lg bg-indigo-600 px-5 py-2 text-white hover:bg-indigo-700"
                                >
                                    Save Meal
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </div>
    );
}
