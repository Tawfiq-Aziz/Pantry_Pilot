<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MealJournalEntry extends Model
{
    protected $fillable = [
        'user_id',
        'meal_name',
        'meal_date',
        'notes',
        'rating',
    ];

    protected function casts(): array
    {
        return [
            'meal_date' => 'date',
            'rating' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
