<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table): void {
            $table->id();
            $table->string('name')->unique();
            $table->timestampsTz();
        });

        Schema::create('units_of_measure', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 24)->unique();
            $table->string('name');
            $table->unsignedSmallInteger('precision');
            $table->timestampsTz();
        });

        Schema::create('products', function (Blueprint $table): void {
            $table->id();
            $table->string('sku', 64)->unique();
            $table->string('name');
            $table->text('description')->nullable();
            $table->foreignId('category_id')->index()->constrained()->restrictOnDelete();
            $table->foreignId('unit_of_measure_id')->index()->constrained('units_of_measure')->restrictOnDelete();
            $table->decimal('reference_cost', 20, 4)->nullable();
            $table->decimal('price', 20, 4)->nullable();
            $table->timestampTz('archived_at')->nullable();
            $table->timestampsTz();
        });

        Schema::create('warehouses', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('name');
            $table->timestampTz('archived_at')->nullable();
            $table->timestampsTz();
        });

        Schema::create('storage_locations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->string('code', 64);
            $table->string('name');
            $table->boolean('is_transit')->default(false);
            $table->timestampTz('archived_at')->nullable();
            $table->timestampsTz();
            $table->unique(['warehouse_id', 'code']);
        });

        DB::statement("ALTER TABLE units_of_measure ADD CHECK (code ~ '^[A-Z0-9][A-Z0-9._-]*$')");
        DB::statement("ALTER TABLE products ADD CHECK (sku ~ '^[A-Z0-9][A-Z0-9._-]*$')");
        DB::statement("ALTER TABLE warehouses ADD CHECK (code ~ '^[A-Z0-9][A-Z0-9._-]*$')");
        DB::statement("ALTER TABLE storage_locations ADD CHECK (code ~ '^[A-Z0-9][A-Z0-9._-]*$')");
        DB::statement("ALTER TABLE storage_locations ADD CHECK (is_transit = (code = 'TRANSIT') AND (NOT is_transit OR archived_at IS NULL))");
        DB::statement('ALTER TABLE units_of_measure ADD CHECK (precision BETWEEN 0 AND 6)');
        DB::statement('ALTER TABLE products ADD CHECK (reference_cost >= 0 AND price >= 0)');
        DB::statement('CREATE UNIQUE INDEX storage_locations_one_transit_per_warehouse ON storage_locations (warehouse_id) WHERE is_transit');
    }

    public function down(): void
    {
        Schema::dropIfExists('storage_locations');
        Schema::dropIfExists('warehouses');
        Schema::dropIfExists('products');
        Schema::dropIfExists('units_of_measure');
        Schema::dropIfExists('categories');
    }
};
