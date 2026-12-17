<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GroceryPurchase extends Model
{
    protected $fillable = ['user_id', 'purchased_on', 'items', 'total_cents'];

    protected function casts(): array
    {
        return ['items' => 'array', 'total_cents' => 'integer'];
    }
}
