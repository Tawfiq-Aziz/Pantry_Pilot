<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BudgetItem extends Model
{
    protected $fillable = [
        'user_id',
        'name',
        'category',
        'expected_price',
        'quantity',
    ];

    protected $appends = ['estimated_cost'];

    protected function casts(): array
    {
        return [
            'expected_price' => 'float',
            'quantity' => 'float',
        ];
    }

    public function getEstimatedCostAttribute(): float
    {
        return round((float) $this->expected_price * (float) $this->quantity, 2);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
