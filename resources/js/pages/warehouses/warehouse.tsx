import { Form, Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Errors, Field, Pages } from '@/features/identity/admin-controls';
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

type Warehouse = {
    id: number;
    code: string;
    name: string;
    archived_at: string | null;
};
type Location = Warehouse & { is_transit: boolean };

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
}: {
    warehouse: Warehouse | null;
    locations: Page<Location> | null;
    canManage: boolean;
}) {
    const title = warehouse ? warehouse.name : 'Create warehouse';

    return (
        <div className="max-w-5xl space-y-6 p-4 sm:p-6">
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
                <Button variant="outline" asChild>
                    <Link href={index()}>Back to warehouses</Link>
                </Button>
            </header>
            <Form
                key={warehouse?.id ?? 'new'}
                action={warehouse ? update(warehouse.id) : store()}
                errorBag="warehouse-details"
                disableWhileProcessing
                className="space-y-4 rounded-lg border bg-card p-4 sm:p-6"
            >
                {({ errors, processing }) => (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Warehouse code"
                                name="code"
                                defaultValue={warehouse?.code}
                                maxLength={64}
                                required
                                readOnly={!canManage}
                            />
                            <Field
                                label="Warehouse name"
                                name="name"
                                defaultValue={warehouse?.name}
                                maxLength={255}
                                required
                                readOnly={!canManage}
                            />
                        </div>
                        <Errors errors={errors} />
                        {canManage && (
                            <Button type="submit" disabled={processing}>
                                {warehouse
                                    ? 'Save warehouse'
                                    : 'Create warehouse'}
                            </Button>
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
                        <div className="rounded-lg border bg-muted/25 p-4">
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
