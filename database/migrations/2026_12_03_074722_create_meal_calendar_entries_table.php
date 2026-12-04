<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('meal_calendar_entries', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->date('meal_date');
            $table->string('meal_type', 20);
            $table->string('meal_name', 255);
            $table->text('notes')->nullable();

            $table->timestamps();

            $table->unique(
                ['user_id', 'meal_date', 'meal_type'],
                'meal_calendar_user_date_type_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('meal_calendar_entries');
    }
};
