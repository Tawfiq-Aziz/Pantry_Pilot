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
        'is_completed',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'float',
            'is_completed' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
