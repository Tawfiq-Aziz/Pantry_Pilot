<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SavedRecipe extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'meal_id',
        'meal_name',
        'meal_image',
    ];

    // Each saved recipe belongs to a registered user
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}

