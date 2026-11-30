import { Form, Head, Link } from '@inertiajs/react';
import { Warehouse as WarehouseIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Errors,
    Field,
    FilterSelect,
    Pages,
} from '@/features/identity/admin-controls';
import type { Page } from '@/features/identity/admin-controls';
import {
    ArchiveRecord,
    RecordStatus,
} from '@/features/master-data/record-controls';
import { archive, index, store, update } from '@/routes/warehouses';
import {
    archive as archiveLocation,
    store as storeLocation,
    update as updateLocation,
} from '@/routes/warehouses/locations';

type Manager = { id: number; name: string };

type Warehouse = {
    id: number;
    code: string;
    name: string;
    archived_at: string | null;
    manager: Manager | null;
};
type Location = Omit<Warehouse, 'manager'> & { is_transit: boolean };

function LocationForm({
    warehouse,
    location,
}: {
    warehouse: Warehouse;
    location?: Location;
}) {
    const keys = location
        ? { warehouse: warehouse.id, location: location.id }
        : undefined;

    return (
        <Form
            action={keys ? updateLocation(keys) : storeLocation(warehouse.id)}
            errorBag={`location-${location?.id ?? 'new'}`}
            resetOnSuccess={!location}
            className="space-y-3"
        >
            {({ errors, processing }) => (
                <>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            label="Location code"
                            name="code"
                            defaultValue={location?.code}
                            required
                            maxLength={64}
                        />
                        <Field
                            label="Location name"
                            name="name"
                            defaultValue={location?.name}
                            required
                            maxLength={255}
                        />
                    </div>
                    <Errors errors={errors} />
                    <Button
                        type="submit"
                        size="sm"
                        variant={location ? 'outline' : 'default'}
                        disabled={processing}
                    >
                        {location ? 'Save location' : 'Add location'}
                    </Button>
                </>
            )}
        </Form>
    );
}

export default function WarehouseEditor({
    warehouse,
    locations,
    canManage,
    managers,
}: {
    warehouse: Warehouse | null;
    locations: Page<Location> | null;
    canManage: boolean;
    managers: Manager[];
}) {
    const title = warehouse ? warehouse.name : 'Create warehouse';
    const manager = warehouse?.manager;
    const [name, setName] = useState(warehouse?.name ?? '');
    const [code, setCode] = useState(warehouse?.code ?? '');
    const [managerId, setManagerId] = useState(
        manager ? String(manager.id) : 'unassigned',
    );
    const managerOptions = [
        { value: 'unassigned', label: 'Unassigned' },
        ...managers.map((option) => ({
            value: String(option.id),
            label: option.name,
        })),
        ...(manager && !managers.some((option) => option.id === manager.id)
            ? [
                  {
                      value: String(manager.id),
                      label: `${manager.name} (current assignment)`,
                  },
              ]
            : []),
    ];

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title={title} />
            <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold">{title}</h1>
                    {warehouse && (
                        <RecordStatus
                            archived={Boolean(warehouse.archived_at)}
                        />
                    )}
                </div>
                {warehouse && (
                    <Button variant="outline" asChild>
                        <Link href={index()}>Back to warehouses</Link>
                    </Button>
                )}
            </header>
            <Form
                key={warehouse?.id ?? 'new'}
                action={warehouse ? update(warehouse.id) : store()}
                errorBag="warehouse-details"
                disableWhileProcessing
                className="overflow-hidden rounded-lg border bg-card"
            >
                {({ errors, processing }) => (
                    <>
                        <div className="grid divide-y lg:grid-cols-[3fr_2fr] lg:divide-x lg:divide-y-0">
                            <section className="min-w-0 space-y-5 p-4 sm:p-6">
                                <h2 className="font-semibold">
                                    Warehouse details
                                </h2>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field
                                        label="Warehouse code"
                                        name="code"
                                        defaultValue={warehouse?.code}
                                        onChange={(event) =>
                                            setCode(event.target.value)
                                        }
                                        maxLength={64}
                                        required
                                        readOnly={!canManage}
                                    />
                                    <Field
                                        label="Warehouse name"
                                        name="name"
                                        defaultValue={warehouse?.name}
                                        onChange={(event) =>
                                            setName(event.target.value)
                                        }
                                        maxLength={255}
                                        required
                                        readOnly={!canManage}
                                    />
                                </div>
                                <div className="space-y-4 border-t pt-5">
                                    <h2 className="font-semibold">
                                        Management
                                    </h2>
                                    {canManage ? (
                                        <FilterSelect
                                            name="manager_id"
                                            label="Manager"
                                            defaultValue={
                                                manager
                                                    ? String(manager.id)
                                                    : 'unassigned'
                                            }
                                            options={managerOptions}
                                            onValueChange={setManagerId}
                                        />
                                    ) : (
                                        <Field
                                            label="Manager"
                                            readOnly
                                            value={
                                                manager?.name ?? 'Unassigned'
                                            }
                                        />
                                    )}
                                </div>
                            </section>
                            <section
                                className="min-w-0 space-y-4 bg-muted/25 p-4 sm:p-6"
                                aria-labelledby="warehouse-preview-heading"
                            >
                                <h2
                                    id="warehouse-preview-heading"
                                    className="font-semibold"
                                >
                                    Warehouse preview
                                </h2>
                                <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
                                    <div className="flex items-center gap-3 bg-linear-to-br from-violet-100 to-amber-50 p-4 dark:from-violet-950/40 dark:to-amber-950/25">
                                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-card text-violet-700 dark:text-violet-300">
                                            <WarehouseIcon
                                                aria-hidden="true"
                                                className="size-6"
                                            />
                                        </div>
                                        <div className="min-w-0 wrap-anywhere">
                                            <p className="text-xs font-medium text-muted-foreground">
                                                {code.trim().toUpperCase() ||
                                                    'Warehouse code'}
                                            </p>
                                            <p className="text-lg leading-tight font-semibold">
                                                {name.trim() ||
                                                    'Warehouse name'}
                                            </p>
                                        </div>
                                    </div>
                                    <dl className="border-t p-4 text-sm wrap-anywhere">
                                        <dt className="text-muted-foreground">
                                            Manager
                                        </dt>
                                        <dd className="mt-1 font-medium">
                                            {canManage
                                                ? (managerOptions.find(
                                                      (option) =>
                                                          option.value ===
                                                          managerId,
                                                  )?.label ?? 'Unassigned')
                                                : (manager?.name ??
                                                  'Unassigned')}
                                        </dd>
                                    </dl>
                                </div>
                            </section>
                        </div>
                        {Object.keys(errors).length > 0 && (
                            <div className="px-4 pb-4 sm:px-6">
                                <Errors errors={errors} />
                            </div>
                        )}
                        {canManage && (
                            <div className="flex flex-wrap justify-end gap-2 border-t px-4 py-3 sm:px-6">
                                <Button variant="outline" asChild>
                                    <Link href={index()}>Cancel</Link>
                                </Button>
                                <Button type="submit" disabled={processing}>
                                    {warehouse
                                        ? 'Save warehouse'
                                        : 'Create warehouse'}
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </Form>
            {warehouse && locations && (
                <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
                    <h2 className="font-semibold">Storage locations</h2>
                    {warehouse.archived_at && (
                        <p className="text-sm text-muted-foreground">
                            Locations in this warehouse are unavailable for new
                            work.
                        </p>
                    )}
                    {canManage && (
                        <div className="space-y-3 rounded-lg border bg-muted/25 p-4">
                            <h3 className="text-sm font-semibold">
                                New storage location
                            </h3>
                            <LocationForm warehouse={warehouse} />
                        </div>
                    )}
                    <div className="divide-y overflow-hidden rounded-lg border">
                        {locations.data.map((location) => {
                            const editable =
                                canManage &&
                                !location.is_transit &&
                                !location.archived_at;
                            return (
                                <div
                                    key={location.id}
                                    className="space-y-3 p-4"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="font-medium">
                                            {location.code} · {location.name}
                                        </h3>
                                        <span className="text-sm">
                                            {location.is_transit ? (
                                                'System transit'
                                            ) : (
                                                <RecordStatus
                                                    archived={Boolean(
                                                        location.archived_at,
                                                    )}
                                                />
                                            )}
                                        </span>
                                    </div>
                                    {editable && (
                                        <details className="space-y-3">
                                            <summary className="text-sm font-medium">
                                                Manage {location.code}
                                            </summary>
                                            <LocationForm
                                                warehouse={warehouse}
                                                location={location}
                                            />
                                            <ArchiveRecord
                                                action={archiveLocation({
                                                    warehouse: warehouse.id,
                                                    location: location.id,
                                                })}
                                                label={`location ${location.code}`}
                                            />
                                        </details>
                                    )}
                                </div>
                            );
                        })}
                        <Pages page={locations} />
                    </div>
                </section>
            )}
            {warehouse && canManage && (
                <ArchiveRecord
                    action={archive(warehouse.id)}
                    label="warehouse"
                />
            )}
        </div>
    );
}
