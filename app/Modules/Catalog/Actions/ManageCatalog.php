<?php

namespace App\Modules\Catalog\Actions;

use App\Contracts\MasterDataUsage;
use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\UnitOfMeasure;
use App\Modules\Identity\Capability;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

final class ManageCatalog
{
    public function __construct(private RecordAudit $audit, private MasterDataUsage $usage) {}

    /** @param array<string, mixed> $attributes */
    public function saveProduct(User $actor, ?Product $product, array $attributes): Product
    {
        try {
            return DB::transaction(function () use ($actor, $product, $attributes): Product {
                Gate::forUser($actor)->authorize(($product ? Capability::UpdateProducts : Capability::CreateProducts)->value);
                $record = $product ? Product::query()->lockForUpdate()->findOrFail($product->id) : new Product;
                if (! $record->isActive()) {
                    throw ValidationException::withMessages(['product' => 'Archived products are read only.']);
                }

                UnitOfMeasure::query()->lockForUpdate()->findOrFail($attributes['unit_of_measure_id']);
                $record->fill($attributes + ['description' => null, 'reference_cost' => null, 'price' => null]);
                if ($product && $record->isDirty(['sku', 'unit_of_measure_id']) && $this->usage->productHasHistory($product->id)) {
                    throw ValidationException::withMessages(['sku' => 'The SKU and base unit are fixed once the product has operational history.']);
                }

                $record->save();
                $this->audit->handle($product ? AuditEvent::ProductUpdated : AuditEvent::ProductCreated, $record->id, $actor->id);

                return $record;
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['sku' => 'This SKU already exists.']);
        }
    }

    public function archiveProduct(User $actor, Product $product): void
    {
        DB::transaction(function () use ($actor, $product): void {
            Gate::forUser($actor)->authorize(Capability::ArchiveProducts->value);
            $record = Product::query()->lockForUpdate()->findOrFail($product->id);
            if (! $record->isActive()) {
                return;
            }

            if ($this->usage->blocksProductArchive($record->id)) {
                throw ValidationException::withMessages(['product' => 'Clear live stock and open work before archiving this product.']);
            }

            $record->forceFill(['archived_at' => now()])->save();
            $this->audit->handle(AuditEvent::ProductArchived, $record->id, $actor->id);
        });
    }

    public function saveCategory(User $actor, ?Category $category, string $name): void
    {
        try {
            DB::transaction(function () use ($actor, $category, $name): void {
                Gate::forUser($actor)->authorize(($category ? Capability::UpdateProducts : Capability::CreateProducts)->value);
                $record = $category ? Category::query()->lockForUpdate()->findOrFail($category->id) : new Category;
                $record->fill(['name' => $name])->save();
                $this->audit->handle($category ? AuditEvent::CategoryUpdated : AuditEvent::CategoryCreated, $record->id, $actor->id);
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['name' => 'This category already exists.']);
        }
    }

    /** @param array<string, mixed> $attributes */
    public function saveUnit(User $actor, ?UnitOfMeasure $unit, array $attributes): void
    {
        try {
            DB::transaction(function () use ($actor, $unit, $attributes): void {
                Gate::forUser($actor)->authorize(($unit ? Capability::UpdateProducts : Capability::CreateProducts)->value);
                $record = $unit ? UnitOfMeasure::query()->lockForUpdate()->findOrFail($unit->id) : new UnitOfMeasure;
                $record->fill($attributes);
                if ($unit && $record->isDirty('precision') && Product::query()->where('unit_of_measure_id', $unit->id)->exists()) {
                    throw ValidationException::withMessages(['precision' => 'Create a new unit to change precision for future products.']);
                }

                $record->save();
                $this->audit->handle($unit ? AuditEvent::UnitOfMeasureUpdated : AuditEvent::UnitOfMeasureCreated, $record->id, $actor->id);
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['code' => 'This unit code already exists.']);
        }
    }
}
