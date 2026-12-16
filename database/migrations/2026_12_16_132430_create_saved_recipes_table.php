<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('saved_recipes', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->string('meal_id', 50);
            $table->string('meal_name');
            $table->text('meal_image')->nullable();

            $table->timestamps();

            // Prevent a user from saving the same recipe twice
            $table->unique(['user_id', 'meal_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('saved_recipes');
    }
};
