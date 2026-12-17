import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { useEffect, useState } from 'react';

const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const inputClass =
    'w-full rounded-md border border-gray-300 px-3 py-2 text-center text-lg tabular-nums focus:border-green-600 focus:ring-green-600';

export default function Index() {
    const [minutes, setMinutes] = useState('5');
    const [seconds, setSeconds] = useState('0');
    const [remainingSeconds, setRemainingSeconds] = useState(0);
    const [deadline, setDeadline] = useState<number | null>(null);
    const [isRunning, setIsRunning] = useState(false);
    const [hasStarted, setHasStarted] = useState(false);
    const [completed, setCompleted] = useState(false);
    const [error, setError] = useState('');
    const [notificationPermission, setNotificationPermission] = useState<
        'default' | 'granted' | 'denied' | 'unsupported'
    >(() =>
        typeof Notification === 'undefined'
            ? 'unsupported'
            : Notification.permission,
    );

    const configuredSeconds = Number(minutes) * 60 + Number(seconds);
    const displayedSeconds = hasStarted
        ? remainingSeconds
        : Math.max(0, configuredSeconds);

    useEffect(() => {
        if (!isRunning || deadline === null) return;

        const tick = () => {
            const nextRemaining = Math.max(
                0,
                Math.ceil((deadline - Date.now()) / 1000),
            );
            setRemainingSeconds(nextRemaining);

            if (nextRemaining === 0) {
                setIsRunning(false);
                setDeadline(null);
                setCompleted(true);

                if (
                    typeof Notification !== 'undefined' &&
                    Notification.permission === 'granted'
                ) {
                    new Notification('Cooking timer complete', {
                        body: 'Your cooking timer has finished.',
                    });
                }
            }
        };

        tick();
        const interval = window.setInterval(tick, 200);
        return () => window.clearInterval(interval);
    }, [deadline, isRunning]);

    const startTimer = () => {
        const minuteValue = Number(minutes);
        const secondValue = Number(seconds);
        const duration =
            hasStarted && remainingSeconds > 0
                ? remainingSeconds
                : minuteValue * 60 + secondValue;

        if (
            !Number.isInteger(minuteValue) ||
            minuteValue < 0 ||
            minuteValue > 999 ||
            !Number.isInteger(secondValue) ||
            secondValue < 0 ||
            secondValue > 59 ||
            duration < 1
        ) {
            setError(
                'Set a timer from 1 second to 999 minutes and 59 seconds.',
            );
            return;
        }

        setError('');
        setCompleted(false);
        setHasStarted(true);
        setRemainingSeconds(duration);
        setDeadline(Date.now() + duration * 1000);
        setIsRunning(true);
    };

    const pauseTimer = () => {
        if (deadline !== null) {
            setRemainingSeconds(
                Math.max(0, Math.ceil((deadline - Date.now()) / 1000)),
            );
        }
        setDeadline(null);
        setIsRunning(false);
    };

    const resetTimer = () => {
        setDeadline(null);
        setIsRunning(false);
        setHasStarted(false);
        setRemainingSeconds(0);
        setCompleted(false);
        setError('');
    };

    const enableNotifications = async () => {
        if (typeof Notification === 'undefined') return;
        try {
            setNotificationPermission(await Notification.requestPermission());
        } catch {
            setNotificationPermission('denied');
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Cooking Timer
                </h2>
            }
        >
            <Head
                title={
                    isRunning
                        ? `${formatTime(displayedSeconds)} - Cooking Timer`
                        : 'Cooking Timer - PantryPilot'
                }
            />

            <div className="min-h-screen bg-gray-50 py-8">
                <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 lg:px-8">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-wide text-green-700">
                            F13 · Kitchen timer
                        </p>
                        <h1 className="mt-1 text-3xl font-bold text-gray-900">
                            Cooking Timer
                        </h1>
                    </div>

                    <section className="rounded-md border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
                        <div className="text-center">
                            <output
                                aria-label="Time remaining"
                                aria-live="off"
                                className="block font-mono text-6xl font-semibold tabular-nums text-gray-900 sm:text-7xl"
                            >
                                {formatTime(displayedSeconds)}
                            </output>
                            <p className="mt-2 text-sm text-gray-500">
                                {isRunning
                                    ? 'Timer running'
                                    : completed
                                      ? 'Finished'
                                      : hasStarted
                                        ? 'Paused'
                                        : 'Ready'}
                            </p>
                        </div>

                        <div className="mx-auto mt-7 grid max-w-sm grid-cols-2 gap-4">
                            <label className="text-sm font-medium text-gray-700">
                                Minutes
                                <input
                                    type="number"
                                    min="0"
                                    max="999"
                                    step="1"
                                    value={minutes}
                                    disabled={isRunning}
                                    onChange={(event) => {
                                        setMinutes(event.target.value);
                                        setHasStarted(false);
                                        setCompleted(false);
                                        setError('');
                                    }}
                                    className={`${inputClass} mt-1 disabled:bg-gray-100`}
                                />
                            </label>
                            <label className="text-sm font-medium text-gray-700">
                                Seconds
                                <input
                                    type="number"
                                    min="0"
                                    max="59"
                                    step="1"
                                    value={seconds}
                                    disabled={isRunning}
                                    onChange={(event) => {
                                        setSeconds(event.target.value);
                                        setHasStarted(false);
                                        setCompleted(false);
                                        setError('');
                                    }}
                                    className={`${inputClass} mt-1 disabled:bg-gray-100`}
                                />
                            </label>
                        </div>

                        {error && (
                            <p
                                role="alert"
                                className="mx-auto mt-4 max-w-sm text-sm text-red-700"
                            >
                                {error}
                            </p>
                        )}

                        {completed && (
                            <div
                                role="alert"
                                className="mt-6 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-center font-semibold text-amber-950"
                            >
                                Time is up. Your cooking timer has finished.
                            </div>
                        )}

                        <div className="mt-7 flex flex-wrap justify-center gap-3">
                            {isRunning ? (
                                <button
                                    type="button"
                                    onClick={pauseTimer}
                                    className="rounded-md bg-amber-600 px-5 py-2.5 font-semibold text-white hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-600 focus:ring-offset-2"
                                >
                                    Pause
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={startTimer}
                                    className="rounded-md bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2"
                                >
                                    {hasStarted && remainingSeconds > 0
                                        ? 'Resume'
                                        : 'Start'}
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={resetTimer}
                                disabled={!hasStarted && !completed}
                                className="rounded-md border border-gray-300 px-5 py-2.5 font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Reset
                            </button>
                        </div>

                        {notificationPermission === 'default' && (
                            <div className="mt-6 text-center">
                                <button
                                    type="button"
                                    onClick={() => void enableNotifications()}
                                    className="text-sm font-medium text-green-800 underline decoration-green-400 underline-offset-2 hover:text-green-950"
                                >
                                    Enable desktop notification
                                </button>
                            </div>
                        )}
                        {notificationPermission === 'denied' && (
                            <p className="mt-6 text-center text-sm text-gray-500">
                                Desktop notifications are blocked in your
                                browser.
                            </p>
                        )}
                    </section>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
