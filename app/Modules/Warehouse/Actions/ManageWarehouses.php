<?php

namespace App\Modules\Warehouse\Actions;

use App\Contracts\MasterDataUsage;
use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Identity\Capability;
use App\Modules\Warehouse\Models\StorageLocation;
use App\Modules\Warehouse\Models\Warehouse;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

final class ManageWarehouses
{
    public function __construct(private RecordAudit $audit, private MasterDataUsage $usage) {}

    /**
     * @param  array{code: string, name: string, manager_id?: int|null}  $attributes
     * @param  list<array{code: string, name: string}>  $initialLocations
     */
    public function saveWarehouse(User $actor, ?Warehouse $warehouse, array $attributes, array $initialLocations = []): Warehouse
    {
        try {
            return DB::transaction(function () use ($actor, $warehouse, $attributes, $initialLocations): Warehouse {
                Gate::forUser($actor)->authorize(Capability::ManageWarehouses->value);
                $record = $warehouse ? Warehouse::query()->lockForUpdate()->findOrFail($warehouse->id) : new Warehouse;
                $this->ensureActive($record);

                $record->fill($attributes);
                $managerChanged = $record->isDirty('manager_id');
                if ($managerChanged && $record->manager_id !== null) {
                    $manager = User::query()->lockForUpdate()->find($record->manager_id);
                    if (! $manager?->hasCapability(Capability::ManageWarehouses)) {
                        throw ValidationException::withMessages(['manager_id' => 'Select an active user with permission to manage warehouses.']);
                    }
                }

                $record->save();
                $this->audit->handle($warehouse ? AuditEvent::WarehouseUpdated : AuditEvent::WarehouseCreated, $record->id, $actor->id, [
                    'manager_changed' => $managerChanged,
                    'manager_ids' => $record->manager_id === null ? [] : [(int) $record->manager_id],
                ]);
                if (! $warehouse) {
                    $location = $record->locations()->make(['code' => StorageLocation::TRANSIT_CODE, 'name' => 'In transit']);
                    $location->forceFill(['is_transit' => true])->save();
                    $this->audit->handle(AuditEvent::StorageLocationCreated, $location->id, $actor->id);
                    foreach ($initialLocations as $details) {
                        $this->saveLocation($actor, $record, null, $details);
                    }
                }

                return $record;
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['code' => 'This warehouse code already exists.']);
        }
    }

    /** @param array{code: string, name: string} $attributes */
    public function saveLocation(User $actor, Warehouse $warehouse, ?StorageLocation $location, array $attributes): void
    {
        try {
            DB::transaction(function () use ($actor, $warehouse, $location, $attributes): void {
                Gate::forUser($actor)->authorize(Capability::ManageWarehouses->value);
                $parent = Warehouse::query()->lockForUpdate()->findOrFail($warehouse->id);
                $this->ensureActive($parent);

                $record = $location ? $parent->locations()->lockForUpdate()->findOrFail($location->id) : $parent->locations()->make();
                $this->ensureEditableLocation($record);
                if ($attributes['code'] === StorageLocation::TRANSIT_CODE) {
                    throw ValidationException::withMessages(['code' => 'The transit code is reserved for the system location.']);
                }

                $record->fill($attributes)->save();
                $this->audit->handle($location ? AuditEvent::StorageLocationUpdated : AuditEvent::StorageLocationCreated, $record->id, $actor->id);
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['code' => 'This location code already exists in the warehouse.']);
        }
    }

    public function archiveWarehouse(User $actor, Warehouse $warehouse): void
    {
        DB::transaction(function () use ($actor, $warehouse): void {
            Gate::forUser($actor)->authorize(Capability::ManageWarehouses->value);
            $record = Warehouse::query()->lockForUpdate()->findOrFail($warehouse->id);
            if (! $record->isActive()) {
                return;
            }

            if ($this->usage->blocksWarehouseArchive($record->id)) {
                throw ValidationException::withMessages(['warehouse' => 'Clear live stock, transit and open work before archiving this warehouse.']);
            }

            $record->forceFill(['archived_at' => now()])->save();
            $this->audit->handle(AuditEvent::WarehouseArchived, $record->id, $actor->id);
        });
    }

    public function archiveLocation(User $actor, Warehouse $warehouse, StorageLocation $location): void
    {
        DB::transaction(function () use ($actor, $warehouse, $location): void {
            Gate::forUser($actor)->authorize(Capability::ManageWarehouses->value);
            $parent = Warehouse::query()->lockForUpdate()->findOrFail($warehouse->id);
            $this->ensureActive($parent);
            $record = $parent->locations()->lockForUpdate()->findOrFail($location->id);

            abort_if($record->is_transit, 403);
            if (! $record->isActive()) {
                return;
            }

            if ($this->usage->blocksLocationArchive($record->id)) {
                throw ValidationException::withMessages(['location' => 'Clear live stock and open work before archiving this location.']);
            }

            $record->forceFill(['archived_at' => now()])->save();
            $this->audit->handle(AuditEvent::StorageLocationArchived, $record->id, $actor->id);
        });
    }

    private function ensureActive(Warehouse $warehouse): void
    {
        if (! $warehouse->isActive()) {
            throw ValidationException::withMessages(['warehouse' => 'Archived warehouses are read only.']);
        }
    }

    private function ensureEditableLocation(StorageLocation $location): void
    {
        abort_if($location->is_transit, 403);
        if (! $location->isActive()) {
            throw ValidationException::withMessages(['location' => 'Archived locations are read only.']);
        }
    }
}
