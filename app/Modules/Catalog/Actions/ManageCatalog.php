<?php

namespace App\Modules\Catalog\Actions;

use App\Contracts\MasterDataUsage;
use App\Contracts\ProductStockCapacity;
use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\UnitOfMeasure;
use App\Modules\Identity\Capability;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Throwable;

final class ManageCatalog
{
    public function __construct(private RecordAudit $audit, private MasterDataUsage $usage, private ProductImages $images, private ProductStockCapacity $capacity) {}

    /**
     * @param  array<string, mixed>  $attributes
     * @param  array<array-key, string|null>  $limits
     */
    public function saveProduct(User $actor, ?Product $product, array $attributes, ?UploadedFile $image = null, array $limits = []): Product
    {
        $uploaded = null;

        try {
            return DB::transaction(function () use ($actor, $product, $attributes, $image, $limits, &$uploaded): Product {
                Gate::forUser($actor)->authorize(($product ? Capability::UpdateProducts : Capability::CreateProducts)->value);
                $record = $product ? Product::query()->lockForUpdate()->findOrFail($product->id) : new Product;
                if (! $record->isActive()) {
                    throw ValidationException::withMessages(['product' => 'Archived products are read only.']);
                }

                $record->fill($attributes + ['description' => null, 'reference_cost' => null, 'price' => null]);
                $category = Category::query()->lockForUpdate()->findOrFail($record->category_id);
                $unit = UnitOfMeasure::query()->lockForUpdate()->findOrFail($record->unit_of_measure_id);
                $referenceErrors = [];
                if ($category->archived_at !== null && (! $product || $record->isDirty('category_id'))) {
                    $referenceErrors['category_id'] = 'Select an active category.';
                }
                if ($unit->archived_at !== null && (! $product || $record->isDirty('unit_of_measure_id'))) {
                    $referenceErrors['unit_of_measure_id'] = 'Select an active base unit.';
                }
                if ($referenceErrors !== []) {
                    throw ValidationException::withMessages($referenceErrors);
                }
                if ($product && $record->isDirty(['sku', 'unit_of_measure_id']) && $this->usage->productHasHistory($product->id)) {
                    throw ValidationException::withMessages(['sku' => 'The SKU and base unit are fixed once the product has operational history.']);
                }

                if ($product && $record->isDirty('unit_of_measure_id') && $this->capacity->hasLimits($record)) {
                    throw ValidationException::withMessages(['unit_of_measure_id' => 'Clear the warehouse maximums before changing the base unit.']);
                }

                if ($image) {
                    $previousDisk = $record->image_disk;
                    $previousPath = $record->image_path;
                    $uploaded = $this->images->store($image);
                    $record->forceFill(['image_disk' => $uploaded['disk'], 'image_path' => $uploaded['path']]);

                    if ($previousDisk && $previousPath) {
                        DB::afterCommit(fn () => $this->images->discard($previousDisk, $previousPath));
                    }
                }

                $record->save();
                $this->capacity->configure($actor, $record, $limits);
                $this->audit->handle($product ? AuditEvent::ProductUpdated : AuditEvent::ProductCreated, $record->id, $actor->id, [
                    'image_changed' => $image !== null,
                ]);

                return $record;
            });
        } catch (Throwable $exception) {
            if ($uploaded !== null) {
                $this->images->discard($uploaded['disk'], $uploaded['path']);
            }

            if ($exception instanceof UniqueConstraintViolationException) {
                throw ValidationException::withMessages(['sku' => 'This SKU already exists.']);
            }

            throw $exception;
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
                if ($record->archived_at !== null) {
                    throw ValidationException::withMessages(['name' => 'Archived categories are read only.']);
                }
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
                if ($record->archived_at !== null) {
                    throw ValidationException::withMessages(['code' => 'Archived units are read only.']);
                }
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

    public function archiveReference(User $actor, Category|UnitOfMeasure $reference): void
    {
        $this->setReferenceArchived($actor, $reference, true);
    }

    public function unarchiveReference(User $actor, Category|UnitOfMeasure $reference): void
    {
        $this->setReferenceArchived($actor, $reference, false);
    }

    private function setReferenceArchived(User $actor, Category|UnitOfMeasure $reference, bool $archived): void
    {
        DB::transaction(function () use ($actor, $reference, $archived): void {
            Gate::forUser($actor)->authorize(Capability::ArchiveProducts->value);
            $record = $reference->newQuery()->lockForUpdate()->findOrFail($reference->id);
            if (($record->archived_at !== null) === $archived) {
                return;
            }

            $record->forceFill(['archived_at' => $archived ? now() : null])->save();
            $event = $reference instanceof Category
                ? ($archived ? AuditEvent::CategoryArchived : AuditEvent::CategoryUnarchived)
                : ($archived ? AuditEvent::UnitOfMeasureArchived : AuditEvent::UnitOfMeasureUnarchived);
            $this->audit->handle(
                $event,
                $record->id,
                $actor->id,
            );
        });
    }
}
