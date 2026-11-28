<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PantryItem extends Model
{
    protected $fillable = [
        'user_id',
        'name',
        'quantity',
        'unit',
        'category',
        'storage_location',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
