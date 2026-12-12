<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

class PantryItem extends Model
{
    public const STATUS_EXPIRED = 'expired';
    public const STATUS_EXPIRING_SOON = 'expiring_soon';
    public const STATUS_FRESH = 'fresh';
    public const STATUS_NO_DATE = 'no_date';

    protected $fillable = [
        'user_id',
        'name',
        'quantity',
        'unit',
        'category',
        'storage_location',
        'expiry_date',
    ];

    protected function casts(): array
    {
        return [
            'expiry_date' => 'date:Y-m-d',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // Days until expiry: negative = expired, 0 = today, null = no date.
    public function daysUntilExpiry(?Carbon $today = null): ?int
    {
        if ($this->expiry_date === null) {
            return null;
        }

        $today = ($today ?? Carbon::today())->copy()->startOfDay();

        return (int) $today->diffInDays($this->expiry_date->copy()->startOfDay(), false);
    }

    public function expiryStatus(int $warningDays, ?Carbon $today = null): string
    {
        $days = $this->daysUntilExpiry($today);

        if ($days === null) {
            return self::STATUS_NO_DATE;
        }
        if ($days < 0) {
            return self::STATUS_EXPIRED;
        }
        if ($days <= $warningDays) {
            return self::STATUS_EXPIRING_SOON;
        }

        return self::STATUS_FRESH;
    }
}
