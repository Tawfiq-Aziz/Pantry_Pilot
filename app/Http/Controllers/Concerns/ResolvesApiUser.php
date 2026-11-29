<?php

namespace App\Http\Controllers\Concerns;

use App\Models\User;
use Illuminate\Http\Request;

trait ResolvesApiUser
{
    /**
     * Resolve the active user ID for web (authenticated) or API (optional user_id fallback).
     */
    protected function resolveUserId(Request $request): int
    {
        if (auth()->check()) {
            return (int) auth()->id();
        }

        $requestedId = $request->input('user_id') ?? $request->query('user_id');
        if ($requestedId !== null) {
            $user = User::find($requestedId);
            abort_unless($user !== null, 404, 'Specified user_id was not found.');

            return (int) $user->id;
        }

        $defaultUserId = User::value('id');
        abort_if($defaultUserId === null, 422, 'No user exists in database. Please register a user first.');

        return (int) $defaultUserId;
    }

    /**
     * Ensure the target record belongs to the resolved user.
     */
    protected function ensureOwned(int $ownerId, int $userId): void
    {
        abort_unless($ownerId === $userId, 403, 'You do not have permission to access this resource.');
    }

    protected function wantsJson(Request $request): bool
    {
        return $request->is('api/*') || $request->expectsJson();
    }
}
