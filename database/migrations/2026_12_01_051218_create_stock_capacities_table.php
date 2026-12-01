<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_capacities', function (Blueprint $table): void {
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->foreignId('product_id')->index()->constrained()->restrictOnDelete();
            $table->decimal('maximum', 20, 6);
            $table->primary(['warehouse_id', 'product_id']);
        });

        DB::statement('ALTER TABLE stock_capacities ADD CHECK (maximum > 0)');
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_capacities');
    }
};
