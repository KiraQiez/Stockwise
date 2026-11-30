<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_levels', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->foreignId('location_id')->index()->constrained('storage_locations')->restrictOnDelete();
            $table->decimal('on_hand', 20, 6)->default(0);
            $table->decimal('reserved', 20, 6)->default(0);
            $table->unsignedBigInteger('revision')->default(0);
            $table->unique(['product_id', 'location_id']);
        });

        Schema::create('stock_operations', function (Blueprint $table): void {
            $table->id();
            $table->uuid('operation_key')->unique();
            $table->string('kind', 32);
            $table->string('fingerprint', 64);
            $table->foreignId('actor_id')->constrained('users')->restrictOnDelete();
            $table->string('origin_type', 32);
            $table->unsignedBigInteger('origin_id')->nullable();
            $table->string('reason', 500)->nullable();
            $table->timestampTz('posted_at')->useCurrent();
            $table->index(['origin_type', 'origin_id']);
        });

        Schema::create('stock_movements', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('stock_operation_id')->index()->constrained()->restrictOnDelete();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->foreignId('location_id')->index()->constrained('storage_locations')->restrictOnDelete();
            $table->decimal('on_hand_delta', 20, 6);
            $table->decimal('reserved_delta', 20, 6);
            $table->foreignId('corrects_movement_id')->nullable()->unique()->constrained('stock_movements')->restrictOnDelete();
            $table->index(['product_id', 'location_id', 'id']);
        });

        Schema::create('stock_reservations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->foreignId('location_id')->index()->constrained('storage_locations')->restrictOnDelete();
            $table->foreignId('stock_operation_id')->unique()->constrained()->restrictOnDelete();
            $table->decimal('remaining', 20, 6);
            $table->index(['product_id', 'location_id']);
        });

        Schema::create('stock_transfers', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('source_location_id')->index()->constrained('storage_locations')->restrictOnDelete();
            $table->foreignId('destination_location_id')->index()->constrained('storage_locations')->restrictOnDelete();
            $table->string('status', 16)->default('draft');
            $table->timestampsTz();
        });

        Schema::create('stock_transfer_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('stock_transfer_id')->constrained()->restrictOnDelete();
            $table->foreignId('product_id')->index()->constrained()->restrictOnDelete();
            $table->decimal('quantity', 20, 6);
            $table->decimal('received', 20, 6)->default(0);
            $table->decimal('returned', 20, 6)->default(0);
            $table->decimal('lost', 20, 6)->default(0);
            $table->unique(['stock_transfer_id', 'product_id']);
        });

        Schema::create('stock_thresholds', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->foreignId('warehouse_id')->nullable()->index()->constrained()->restrictOnDelete();
            $table->decimal('minimum', 20, 6);
        });

        DB::statement('ALTER TABLE stock_levels ADD CHECK (on_hand >= 0 AND reserved >= 0 AND reserved <= on_hand AND revision >= 0)');
        DB::statement('ALTER TABLE stock_movements ADD CHECK (on_hand_delta <> 0 OR reserved_delta <> 0)');
        DB::statement('ALTER TABLE stock_reservations ADD CHECK (remaining >= 0)');
        DB::statement("ALTER TABLE stock_transfers ADD CHECK (source_location_id <> destination_location_id AND status IN ('draft', 'in_transit', 'closed', 'cancelled'))");
        DB::statement('ALTER TABLE stock_transfer_items ADD CHECK (quantity > 0 AND received >= 0 AND returned >= 0 AND lost >= 0 AND received + returned + lost <= quantity)');
        DB::statement('ALTER TABLE stock_thresholds ADD CHECK (minimum >= 0), ADD UNIQUE NULLS NOT DISTINCT (product_id, warehouse_id)');
    }

    public function down(): void
    {
        foreach (['stock_thresholds', 'stock_transfer_items', 'stock_transfers', 'stock_reservations', 'stock_movements', 'stock_operations', 'stock_levels'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
