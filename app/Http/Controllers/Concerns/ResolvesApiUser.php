<?php

namespace App\Http\Controllers\Concerns;

use Illuminate\Http\Request;

trait ResolvesApiUser
{
    protected function resolveUserId(Request $request): int
    {
        return (int) $request->user()->getAuthIdentifier();
    }

    protected function ensureOwned(int $ownerId, int $userId): void
    {
        abort_unless($ownerId === $userId, 403, 'You do not have permission to access this resource.');
    }

    protected function wantsJson(Request $request): bool
    {
        return $request->is('api/*') || $request->expectsJson();
    }
}
