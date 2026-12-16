<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('grocery_items', function (Blueprint $table) {
            $table->decimal('expected_price', 10, 2)->nullable();
        });

        // Match each existing checklist row at most once, preserving units and completion.
        foreach (DB::table('budget_items')->lazyById() as $item) {
            $key = [
                'user_id' => $item->user_id,
                'name' => $item->name,
                'category' => $item->category,
                'quantity' => $item->quantity,
            ];
            $id = DB::table('grocery_items')->where($key)->whereNull('expected_price')
                ->orderBy('id')->value('id');

            if ($id !== null) {
                DB::table('grocery_items')->where('id', $id)->update(['expected_price' => $item->expected_price]);
            } else {
                DB::table('grocery_items')->insert($key + [
                    'expected_price' => $item->expected_price,
                    'created_at' => $item->created_at,
                    'updated_at' => $item->updated_at,
                ]);
            }
        }

        Schema::drop('budget_items');
    }

    public function down(): void
    {
        Schema::create('budget_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('category')->default('Other');
            $table->decimal('expected_price', 10, 2);
            $table->decimal('quantity', 10, 2)->default(1);
            $table->timestamps();
        });

        $columns = ['user_id', 'name', 'category', 'expected_price', 'quantity', 'created_at', 'updated_at'];
        DB::table('budget_items')->insertUsing($columns,
            DB::table('grocery_items')->select($columns)->whereNotNull('expected_price')
        );
        Schema::table('grocery_items', function (Blueprint $table) {
            $table->dropColumn('expected_price');
        });
    }
};
