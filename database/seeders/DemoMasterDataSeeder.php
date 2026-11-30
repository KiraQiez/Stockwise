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
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use LogicException;
use RuntimeException;

class DemoMasterDataSeeder extends Seeder
{
    public const array WAREHOUSES = [
        'KUL-01' => ['Kuala Lumpur Distribution Centre', ['A-01' => 'Main stockroom', 'PK-01' => 'Packing stock', 'ST-01' => 'Bulk storage']],
        'PEN-01' => ['Penang Fulfilment Centre', ['A-01' => 'Main stockroom', 'PK-01' => 'Pick face', 'ST-01' => 'Bulk storage']],
        'JHB-01' => ['Johor Bahru Logistics Hub', ['A-01' => 'Main stockroom', 'PK-01' => 'Packing supplies', 'ST-01' => 'Bulk storage']],
        'IPH-01' => ['Ipoh Regional Depot', ['A-01' => 'Main stockroom', 'PK-01' => 'Pick face', 'ST-01' => 'Bulk storage']],
    ];

    /** @var array<string, array{string, string, string, string, string}> */
    public const array PRODUCTS = [
        'CTN-4030' => ['Double-wall shipping carton, 40 × 30 cm', 'Cartons and mailers', 'EA', '2.40', '3.90'],
        'TAP-4850' => ['Clear packing tape, 48 mm × 50 m', 'Packing supplies', 'RL', '3.50', '5.90'],
        'LBL-100150' => ['Thermal shipping labels, 100 × 150 mm', 'Labels and printing', 'RL', '9.50', '14.00'],
        'WRP-0500' => ['Protective bubble wrap, 500 mm wide', 'Packing supplies', 'M', '1.20', '2.00'],
        'PPE-GLV-M' => ['Coated handling gloves, medium', 'Warehouse supplies', 'EA', '4.00', '6.50'],
        'CTN-3020' => ['Single-wall shipping carton, 30 × 20 cm', 'Cartons and mailers', 'EA', '1.45', '2.60'],
        'CTN-6040' => ['Double-wall shipping carton, 60 × 40 cm', 'Cartons and mailers', 'EA', '4.80', '7.50'],
        'CTN-4545' => ['Heavy-duty square carton, 45 cm', 'Cartons and mailers', 'EA', '5.70', '8.90'],
        'MLR-K06' => ['Kraft padded mailer, size 6', 'Cartons and mailers', 'EA', '0.78', '1.40'],
        'MLR-A4' => ['Recycled poly mailer, A4', 'Cartons and mailers', 'EA', '0.44', '0.85'],
        'MLR-A3' => ['Recycled poly mailer, A3', 'Cartons and mailers', 'EA', '0.65', '1.20'],
        'MLR-BK1' => ['Self-seal book mailer, small', 'Cartons and mailers', 'EA', '1.15', '1.90'],
        'TAP-4875' => ['Brown packing tape, 48 mm × 75 m', 'Packing supplies', 'RL', '4.10', '6.20'],
        'TAP-PPR50' => ['Reinforced paper tape, 50 mm', 'Packing supplies', 'RL', '5.40', '8.30'],
        'WRP-KRFT' => ['Kraft honeycomb wrap', 'Packing supplies', 'M', '0.95', '1.65'],
        'WRP-STR450' => ['Hand stretch film, 450 mm', 'Packing supplies', 'RL', '11.90', '17.50'],
        'WRP-MIN100' => ['Mini stretch film, 100 mm', 'Packing supplies', 'RL', '4.20', '6.90'],
        'PKG-EDGE' => ['Cardboard pallet edge protector', 'Packing supplies', 'EA', '0.70', '1.30'],
        'PKG-DOC-A5' => ['Adhesive document pouch, A5', 'Packing supplies', 'EA', '0.22', '0.48'],
        'PKG-DOC-A6' => ['Adhesive document pouch, A6', 'Packing supplies', 'EA', '0.17', '0.39'],
        'LBL-5850' => ['Direct thermal shelf labels, 58 × 50 mm', 'Labels and printing', 'RL', '6.70', '10.90'],
        'LBL-3030' => ['Inventory barcode labels, 30 × 30 mm', 'Labels and printing', 'RL', '5.20', '8.90'],
        'LBL-FRAG' => ['Fragile handling labels', 'Labels and printing', 'RL', '4.70', '7.50'],
        'LBL-RTN' => ['Return routing labels', 'Labels and printing', 'RL', '4.60', '7.20'],
        'RBN-11074' => ['Wax printer ribbon, 110 mm × 74 m', 'Labels and printing', 'RL', '9.80', '15.00'],
        'RBN-110300' => ['Wax-resin printer ribbon, 110 mm × 300 m', 'Labels and printing', 'RL', '21.50', '32.00'],
        'PPE-GLV-L' => ['Coated handling gloves, large', 'Warehouse supplies', 'EA', '4.20', '6.80'],
        'PPE-VST-L' => ['High-visibility vest, large', 'Warehouse supplies', 'EA', '12.40', '19.90'],
        'WHS-SCT-18' => ['Retractable safety cutter, 18 mm', 'Warehouse supplies', 'EA', '8.60', '13.50'],
        'WHS-BLD-18' => ['Replacement safety blades, 18 mm', 'Warehouse supplies', 'EA', '0.85', '1.50'],
        'WHS-TIE-200' => ['Reusable cable tie, 200 mm', 'Warehouse supplies', 'EA', '0.38', '0.75'],
        'WHS-SEAL' => ['Numbered tamper-evident seal', 'Warehouse supplies', 'EA', '0.65', '1.25'],
    ];

    private const array LEGACY_PRODUCTS = [
        'CTN-4030' => ['DEMO-CARTON', 'Shipping cartons', 'Double-wall cartons for outbound parcels.'],
        'TAP-4850' => ['DEMO-TAPE', 'Packing tape', 'Clear tape for sealing shipping cartons.'],
        'LBL-100150' => ['DEMO-LABEL', 'Thermal label rolls', 'Direct thermal labels for parcel dispatch.'],
        'WRP-0500' => ['DEMO-WRAP', 'Protective wrap', 'Cut-to-length wrap for fragile items.'],
        'PPE-GLV-M' => ['DEMO-GLOVE', 'Handling gloves', 'Reusable gloves for warehouse crews.'],
    ];

    public function run(RecordAudit $audit): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('Demo master data can only be seeded in local and testing environments.');
        }

        DB::transaction(function () use ($audit): void {
            $categoryIds = [];
            $legacyCategoryIds = [];
            foreach ([
                'Cartons and mailers' => 'Demo packaging',
                'Packing supplies' => null,
                'Labels and printing' => 'Demo labelling',
                'Warehouse supplies' => 'Demo warehouse supplies',
            ] as $name => $legacyName) {
                $legacy = $legacyName === null ? null : Category::query()->where('name', $legacyName)->first();
                $legacyCategoryIds[$name] = $legacy?->id;
                $this->adopt($audit, $legacy, Category::query()->where('name', $name)->exists(), ['name' => $name], AuditEvent::CategoryCreated, AuditEvent::CategoryUpdated);

                $category = Category::query()->firstOrCreate(['name' => $name]);
                $this->recordCreation($audit, $category, AuditEvent::CategoryCreated);
                $categoryIds[$name] = $category->id;
            }

            $unitIds = [];
            $legacyUnitIds = [];
            foreach (['EA' => ['Each', 0], 'RL' => ['Roll', 0], 'M' => ['Metre', 2]] as $code => [$name, $precision]) {
                $legacy = UnitOfMeasure::query()->where(['code' => 'DEMO-'.$code, 'name' => $name, 'precision' => $precision])->first();
                $legacyUnitIds[$code] = $legacy?->id;
                $this->adopt($audit, $legacy, UnitOfMeasure::query()->where('code', $code)->exists(), ['code' => $code], AuditEvent::UnitOfMeasureCreated, AuditEvent::UnitOfMeasureUpdated);
                $unit = UnitOfMeasure::query()->firstOrCreate(['code' => $code], ['name' => $name, 'precision' => $precision]);
                $this->recordCreation($audit, $unit, AuditEvent::UnitOfMeasureCreated);
                $unitIds[$code] = $unit->id;
            }

            foreach (self::PRODUCTS as $sku => [$name, $category, $unit, $cost, $price]) {
                if (isset(self::LEGACY_PRODUCTS[$sku])) {
                    [$oldSku, $oldName, $description] = self::LEGACY_PRODUCTS[$sku];
                    $categoryKey = in_array($sku, ['TAP-4850', 'WRP-0500'], true) ? 'Cartons and mailers' : $category;
                    $legacy = Product::query()->where('sku', $oldSku)->whereNull('archived_at')->whereNull('image_path')
                        ->where('category_id', $legacyCategoryIds[$categoryKey] ?? $categoryIds[$categoryKey])
                        ->where('unit_of_measure_id', $legacyUnitIds[$unit] ?? $unitIds[$unit] ?? null)
                        ->where(function ($query) use ($oldSku, $oldName, $description, $cost, $price): void {
                            $query->where(['name' => $oldName, 'description' => $description, 'reference_cost' => $cost, 'price' => $price]);
                            if ($oldSku === 'DEMO-CARTON') {
                                $query->orWhere(['name' => 'Demo carton', 'description' => null, 'reference_cost' => null, 'price' => null]);
                            }
                        })->first();
                    $this->adopt($audit, $legacy, Product::query()->where('sku', $sku)->exists(),
                        ['sku' => $sku, 'name' => $name], AuditEvent::ProductCreated, AuditEvent::ProductUpdated);
                }

                $unitId = $unitIds[$unit] ?? throw new LogicException("Unknown fixture unit {$unit}.");
                $product = Product::query()->firstOrCreate(['sku' => $sku], [
                    'name' => $name, 'category_id' => $categoryIds[$category],
                    'unit_of_measure_id' => $unitId, 'reference_cost' => $cost, 'price' => $price,
                ]);
                $this->recordCreation($audit, $product, AuditEvent::ProductCreated);
            }

            $manager = User::query()->where('email', 'warehousemanager@example.com')->first();
            $managerId = $manager?->can(Capability::ManageWarehouses->value) ? $manager->id : null;

            foreach (self::WAREHOUSES as $code => [$name, $bins]) {
                $oldCode = match ($code) {
                    'KUL-01' => 'DEMO-WH',
                    'PEN-01' => 'DEMO-PG',
                    default => null,
                };
                $legacy = $oldCode === null ? null : Warehouse::query()->where('code', $oldCode)
                    ->whereNull('archived_at')->whereIn('name', ['Demo warehouse', 'Kuala Lumpur Demo Warehouse', 'Penang Demo Warehouse'])
                    ->where(fn ($query) => $query->whereNull('manager_id')->orWhere('manager_id', $managerId))->first();
                $this->adopt($audit, $legacy, Warehouse::query()->where('code', $code)->exists(), ['code' => $code, 'name' => $name], AuditEvent::WarehouseCreated, AuditEvent::WarehouseUpdated);
                $warehouse = Warehouse::query()->firstOrCreate(['code' => $code], ['name' => $name, 'manager_id' => $managerId]);
                $this->recordCreation($audit, $warehouse, AuditEvent::WarehouseCreated);
                if (! $warehouse->isActive() || ! $this->createdBySeeder($warehouse, AuditEvent::WarehouseCreated)) {
                    continue;
                }

                $transit = $warehouse->locations()->firstOrCreate(
                    ['code' => StorageLocation::TRANSIT_CODE], ['name' => 'In transit', 'is_transit' => true],
                );
                $this->recordCreation($audit, $transit, AuditEvent::StorageLocationCreated);

                foreach ($bins as $bin => $binName) {
                    $legacyBin = match ($bin) {
                        'A-01' => 'DEMO-BIN',
                        'PK-01' => $oldCode === 'DEMO-WH' ? 'DEMO-PACK' : 'DEMO-PICK',
                        default => null,
                    };
                    $legacyLocation = $legacyBin === null ? null : $warehouse->locations()->where('code', $legacyBin)
                        ->whereNull('archived_at')->where('is_transit', false)->whereIn('name', [$binName, 'Demo storage bin'])->first();
                    $this->adopt($audit, $legacyLocation, $warehouse->locations()->where('code', $bin)->exists(),
                        ['code' => $bin, 'name' => $binName], AuditEvent::StorageLocationCreated, AuditEvent::StorageLocationUpdated);
                    $location = $warehouse->locations()->firstOrCreate(['code' => $bin], ['name' => $binName]);
                    $this->recordCreation($audit, $location, AuditEvent::StorageLocationCreated);
                }
            }
        }, attempts: 3);
    }

    /** @param array<string, string> $attributes */
    private function adopt(RecordAudit $audit, ?Model $legacy, bool $occupied, array $attributes, AuditEvent $created, AuditEvent $updated): void
    {
        if ($legacy === null || ! $this->createdBySeeder($legacy, $created)
            || DB::table('audit_records')->where(['subject_type' => $updated->subjectType(), 'subject_id' => $legacy->getKey(), 'action' => $updated->value])->exists()) {
            return;
        }

        if ($occupied) {
            $this->command?->warn('Skipped renaming an old fixture because its new identifier is already in use.');

            return;
        }

        $legacy->update($attributes);
        $audit->handle($updated, (int) $legacy->getKey());
    }

    private function createdBySeeder(Model $record, AuditEvent $event): bool
    {
        return DB::table('audit_records')->where([
            'actor_id' => null, 'action' => $event->value, 'subject_id' => $record->getKey(),
        ])->exists();
    }

    private function recordCreation(RecordAudit $audit, Model $record, AuditEvent $event): void
    {
        if ($record->wasRecentlyCreated) {
            $audit->handle($event, (int) $record->getKey());
        }
    }
}
