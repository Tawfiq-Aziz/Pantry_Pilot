<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('grocery_purchases', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('purchased_on');
            $table->json('items');
            $table->bigInteger('total_cents');
            $table->timestamps();
            $table->index(['user_id', 'purchased_on']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('grocery_purchases');
    }
};
