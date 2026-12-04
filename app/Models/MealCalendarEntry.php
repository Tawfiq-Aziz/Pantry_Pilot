<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MealCalendarEntry extends Model
{
    protected $fillable = [
        'user_id',
        'meal_date',
        'meal_type',
        'meal_name',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'meal_date' => 'date',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
