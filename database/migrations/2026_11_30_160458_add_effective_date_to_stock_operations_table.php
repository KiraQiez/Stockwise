<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stock_operations', function (Blueprint $table): void {
            $table->date('effective_date')->nullable();
        });

        DB::update('update stock_operations set effective_date = timezone(?, posted_at)::date', [config()->string('app.business_timezone')]);

        Schema::table('stock_operations', function (Blueprint $table): void {
            $table->date('effective_date')->nullable(false)->change();
            $table->index(['effective_date', 'posted_at']);
        });
    }

    public function down(): void
    {
        Schema::table('stock_operations', function (Blueprint $table): void {
            $table->dropIndex(['effective_date', 'posted_at']);
            $table->dropColumn('effective_date');
        });
    }
};
