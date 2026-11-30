<?php

namespace Database\Seeders;

use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\UnitOfMeasure;
use App\Modules\Warehouse\Models\StorageLocation;
use App\Modules\Warehouse\Models\Warehouse;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class DemoMasterDataSeeder extends Seeder
{
    public function run(RecordAudit $audit): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('Demo master data can only be seeded in local and testing environments.');
        }

        DB::transaction(function () use ($audit): void {
            $category = Category::query()->firstOrCreate(['name' => 'Demo packaging']);
            $unit = UnitOfMeasure::query()->firstOrCreate(['code' => 'DEMO-EA'], ['name' => 'Each', 'precision' => 0]);
            $product = Product::query()->firstOrCreate(['sku' => 'DEMO-CARTON'], [
                'name' => 'Demo carton', 'category_id' => $category->id, 'unit_of_measure_id' => $unit->id,
            ]);
            $warehouse = Warehouse::query()->firstOrCreate(['code' => 'DEMO-WH'], ['name' => 'Demo warehouse']);

            foreach ([
                [$category, AuditEvent::CategoryCreated], [$unit, AuditEvent::UnitOfMeasureCreated],
                [$product, AuditEvent::ProductCreated], [$warehouse, AuditEvent::WarehouseCreated],
            ] as [$record, $event]) {
                if ($record->wasRecentlyCreated) {
                    $audit->handle($event, $record->id);
                }
            }

            if ($warehouse->wasRecentlyCreated) {
                $transit = $warehouse->locations()->make(['code' => StorageLocation::TRANSIT_CODE, 'name' => 'In transit']);
                $transit->forceFill(['is_transit' => true])->save();
                $audit->handle(AuditEvent::StorageLocationCreated, $transit->id);
                $physical = $warehouse->locations()->create(['code' => 'DEMO-BIN', 'name' => 'Demo storage bin']);
                $audit->handle(AuditEvent::StorageLocationCreated, $physical->id);
            }
        });
    }
}
