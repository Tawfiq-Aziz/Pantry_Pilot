<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GroceryItem extends Model
{
    protected $fillable = [
        'user_id',
        'name',
        'category',
        'quantity',
        'unit',
        'expected_price',
        'is_completed',
    ];

    protected $appends = ['estimated_cost'];

    public function getEstimatedCostAttribute(): ?float
    {
        return $this->expected_price === null ? null : round($this->expected_price * $this->quantity, 2);
    }

    protected function casts(): array
    {
        return [
            'expected_price' => 'float',
            'quantity' => 'float',
            'is_completed' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
