<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WatchlistItem extends Model
{
    public const STATUS_OUT = 'out_of_stock';
    public const STATUS_LOW = 'low';
    public const STATUS_OK = 'in_stock';

    protected $fillable = [
        'user_id',
        'name',
        'category',
        'current_quantity',
        'minimum_quantity',
        'unit',
    ];

    protected $appends = ['stock_status', 'needs_restock', 'shortfall'];

    protected function casts(): array
    {
        return [
            'current_quantity' => 'float',
            'minimum_quantity' => 'float',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getStockStatusAttribute(): string
    {
        if ($this->current_quantity <= 0) {
            return self::STATUS_OUT;
        }

        return $this->current_quantity <= $this->minimum_quantity
            ? self::STATUS_LOW
            : self::STATUS_OK;
    }

    public function getNeedsRestockAttribute(): bool
    {
        return $this->stock_status !== self::STATUS_OK;
    }

    public function getShortfallAttribute(): float
    {
        if (! $this->needs_restock) {
            return 0;
        }

        $gap = round($this->minimum_quantity - $this->current_quantity, 2);

        return $gap > 0 ? $gap : 1;
    }
}
