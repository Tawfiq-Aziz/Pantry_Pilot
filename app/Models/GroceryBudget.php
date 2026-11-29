<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GroceryBudget extends Model
{
    protected $fillable = [
        'user_id',
        'available_budget',
    ];

    protected function casts(): array
    {
        return [
            'available_budget' => 'float',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
