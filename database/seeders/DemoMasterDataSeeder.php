<?php

namespace Database\Seeders;

use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\UnitOfMeasure;
use App\Modules\Identity\Capability;
use App\Modules\Warehouse\Models\StorageLocation;
use App\Modules\Warehouse\Models\Warehouse;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use LogicException;
use RuntimeException;

class DemoMasterDataSeeder extends Seeder
{
    public function run(RecordAudit $audit): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('Demo master data can only be seeded in local and testing environments.');
        }

        DB::transaction(function () use ($audit): void {
            $categories = [];
            foreach (['Demo packaging', 'Demo labelling', 'Demo warehouse supplies'] as $name) {
                $category = Category::query()->firstOrCreate(['name' => $name]);
                if ($category->wasRecentlyCreated) {
                    $audit->handle(AuditEvent::CategoryCreated, $category->id);
                }
                $categories[$name] = $category->id;
            }

            $units = [];
            foreach (['DEMO-EA' => ['Each', 0], 'DEMO-RL' => ['Roll', 0], 'DEMO-M' => ['Metre', 2]] as $code => [$name, $precision]) {
                $unit = UnitOfMeasure::query()->firstOrCreate(['code' => $code], ['name' => $name, 'precision' => $precision]);
                if ($unit->wasRecentlyCreated) {
                    $audit->handle(AuditEvent::UnitOfMeasureCreated, $unit->id);
                }
                $units[$code] = $unit->id;
            }

            foreach ([
                'DEMO-CARTON' => ['Shipping cartons', 'Double-wall cartons for outbound parcels.', 'Demo packaging', 'DEMO-EA', '2.40', '3.90'],
                'DEMO-TAPE' => ['Packing tape', 'Clear tape for sealing shipping cartons.', 'Demo packaging', 'DEMO-RL', '3.50', '5.90'],
                'DEMO-LABEL' => ['Thermal label rolls', 'Direct thermal labels for parcel dispatch.', 'Demo labelling', 'DEMO-RL', '9.50', '14.00'],
                'DEMO-WRAP' => ['Protective wrap', 'Cut-to-length wrap for fragile items.', 'Demo packaging', 'DEMO-M', '1.20', '2.00'],
                'DEMO-GLOVE' => ['Handling gloves', 'Reusable gloves for warehouse crews.', 'Demo warehouse supplies', 'DEMO-EA', '4.00', '6.50'],
            ] as $sku => [$name, $description, $category, $unit, $cost, $price]) {
                $unitId = $units[$unit] ?? throw new LogicException("Unknown demo unit of measure {$unit}.");
                $product = Product::query()->firstOrCreate(['sku' => $sku], [
                    'name' => $name, 'description' => $description, 'category_id' => $categories[$category],
                    'unit_of_measure_id' => $unitId, 'reference_cost' => $cost, 'price' => $price,
                ]);
                if ($product->wasRecentlyCreated) {
                    $audit->handle(AuditEvent::ProductCreated, $product->id);
                }
            }

            $manager = User::query()->where('email', 'warehousemanager@example.com')->first();
            $managerId = $manager?->can(Capability::ManageWarehouses->value) ? $manager->id : null;

            foreach ([
                'DEMO-WH' => ['Kuala Lumpur Demo Warehouse', ['DEMO-BIN' => 'Main stockroom', 'DEMO-PACK' => 'Packing stock']],
                'DEMO-PG' => ['Penang Demo Warehouse', ['DEMO-BIN' => 'Main stockroom', 'DEMO-PICK' => 'Pick face']],
            ] as $code => [$name, $bins]) {
                $warehouse = Warehouse::query()->firstOrCreate(['code' => $code], ['name' => $name, 'manager_id' => $managerId]);
                if ($warehouse->wasRecentlyCreated) {
                    $audit->handle(AuditEvent::WarehouseCreated, $warehouse->id);
                }

                $transit = $warehouse->locations()->firstOrCreate(
                    ['code' => StorageLocation::TRANSIT_CODE],
                    ['name' => 'In transit', 'is_transit' => true],
                );
                if ($transit->wasRecentlyCreated) {
                    $audit->handle(AuditEvent::StorageLocationCreated, $transit->id);
                }

                foreach ($bins as $bin => $binName) {
                    $location = $warehouse->locations()->firstOrCreate(['code' => $bin], ['name' => $binName]);
                    if ($location->wasRecentlyCreated) {
                        $audit->handle(AuditEvent::StorageLocationCreated, $location->id);
                    }
                }
            }
        });
    }
}
