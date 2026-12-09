<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pantry_items', function (Blueprint $table) {
            $table->date('expiry_date')->nullable()->after('storage_location');
            $table->index(['user_id', 'expiry_date']);
        });

        Schema::dropIfExists('expiry_items');
    }

    public function down(): void
    {
        Schema::table('pantry_items', function (Blueprint $table) {
            $table->dropIndex(['user_id', 'expiry_date']);
            $table->dropColumn('expiry_date');
        });
    }
};
