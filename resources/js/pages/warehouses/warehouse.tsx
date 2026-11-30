import { Form, Head, Link } from '@inertiajs/react';
import {
    MapPin,
    Pencil,
    Plus,
    Trash2,
    Warehouse as WarehouseIcon,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Errors,
    Field,
    FilterSelect,
    Pages,
} from '@/features/identity/admin-controls';
import type { Page } from '@/features/identity/admin-controls';
import {
    DeleteRecordButton,
    RecordStatus,
} from '@/features/master-data/record-controls';
import { archive, index, store, update } from '@/routes/warehouses';
import {
    archive as archiveLocation,
    store as storeLocation,
    update as updateLocation,
} from '@/routes/warehouses/locations';

type Manager = { id: number; name: string };
type LocationDetails = { code: string; name: string };
type Warehouse = LocationDetails & {
    id: number;
    archived_at: string | null;
    manager: Manager | null;
};
type Location = LocationDetails & {
    id: number;
    archived_at: string | null;
    is_transit: boolean;
};
type DraftLocation = LocationDetails & { id: number };
type WarehouseProps = {
    warehouse: Warehouse | null;
    locations: Page<Location> | null;
    canManage: boolean;
    managers: Manager[];
};

export default function WarehousePage(props: WarehouseProps) {
    return <WarehouseEditor key={props.warehouse?.id ?? 'new'} {...props} />;
}

function WarehouseEditor({
    warehouse,
    locations,
    canManage,
    managers,
}: WarehouseProps) {
    const title = warehouse
        ? canManage
            ? 'Edit warehouse'
            : warehouse.name
        : 'Create warehouse';
    const manager = warehouse?.manager;
    const [name, setName] = useState(warehouse?.name ?? '');
    const [code, setCode] = useState(warehouse?.code ?? '');
    const [managerId, setManagerId] = useState(
        manager ? String(manager.id) : 'unassigned',
    );
    const [drafts, setDrafts] = useState<DraftLocation[]>([]);
    const nextDraftId = useRef(0);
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
    const managerName = canManage
        ? (managerOptions.find(({ value }) => value === managerId)?.label ??
          'Unassigned')
        : (manager?.name ?? 'Unassigned');
    const previewLocations = locations?.data ?? drafts;

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title={title} />
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold">{title}</h1>
                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" asChild>
                        <Link href={index()}>Back to warehouses</Link>
                    </Button>
                    {warehouse && canManage && (
                        <DeleteRecordButton
                            action={archive(warehouse.id)}
                            recordType="warehouse"
                            name={warehouse.name}
                        />
                    )}
                </div>
            </header>
            <Form
                action={warehouse ? update(warehouse.id) : store()}
                errorBag="warehouse-details"
                disableWhileProcessing
                className="rounded-lg border bg-card"
            >
                {({ errors, processing }) => (
                    <>
                        <div className="grid gap-px rounded-t-lg bg-border lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                            <section className="min-w-0 space-y-5 rounded-t-lg bg-card p-4 sm:p-6 lg:rounded-tr-none">
                                <h2 className="font-semibold">
                                    Warehouse details
                                </h2>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field
                                        label="Warehouse code"
                                        name="code"
                                        value={code}
                                        onChange={(event) =>
                                            setCode(event.target.value)
                                        }
                                        placeholder="e.g. KUL-01"
                                        maxLength={64}
                                        required
                                        readOnly={!canManage}
                                        aria-invalid={Boolean(errors.code)}
                                    />
                                    <Field
                                        label="Warehouse name"
                                        name="name"
                                        value={name}
                                        onChange={(event) =>
                                            setName(event.target.value)
                                        }
                                        placeholder="e.g. Kuala Lumpur Distribution Centre"
                                        maxLength={255}
                                        required
                                        readOnly={!canManage}
                                        aria-invalid={Boolean(errors.name)}
                                    />
                                </div>
                                <div className="max-w-xs">
                                    {canManage ? (
                                        <FilterSelect
                                            name="manager_id"
                                            label="Manager"
                                            value={managerId}
                                            options={managerOptions}
                                            onValueChange={setManagerId}
                                        />
                                    ) : (
                                        <Field
                                            label="Manager"
                                            readOnly
                                            value={managerName}
                                        />
                                    )}
                                </div>
                                {!warehouse && (
                                    <section className="space-y-3 border-t pt-5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <h2 className="font-semibold">
                                                Storage locations
                                            </h2>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                disabled={drafts.length >= 25}
                                                onClick={() => {
                                                    const id =
                                                        nextDraftId.current++;
                                                    setDrafts((current) => [
                                                        ...current,
                                                        {
                                                            id,
                                                            code: '',
                                                            name: '',
                                                        },
                                                    ]);
                                                }}
                                            >
                                                <Plus aria-hidden="true" /> Add
                                                location
                                            </Button>
                                        </div>
                                        {!drafts.length && (
                                            <p className="text-sm text-muted-foreground">
                                                Add your first storage locations
                                                now or after creating the
                                                warehouse.
                                            </p>
                                        )}
                                        {drafts.map((draft, position) => (
                                            <fieldset
                                                key={draft.id}
                                                className="grid items-end gap-3 rounded-md border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]"
                                            >
                                                <legend className="px-1 text-xs font-medium text-muted-foreground">
                                                    Location {position + 1}
                                                </legend>
                                                <LocationFields
                                                    details={draft}
                                                    position={position}
                                                    errors={errors}
                                                    onChange={(details) =>
                                                        setDrafts((current) =>
                                                            current.map(
                                                                (item) =>
                                                                    item.id ===
                                                                    draft.id
                                                                        ? {
                                                                              ...item,
                                                                              ...details,
                                                                          }
                                                                        : item,
                                                            ),
                                                        )
                                                    }
                                                />
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    aria-label={`Remove location ${position + 1}`}
                                                    onClick={() =>
                                                        setDrafts((current) =>
                                                            current.filter(
                                                                ({ id }) =>
                                                                    id !==
                                                                    draft.id,
                                                            ),
                                                        )
                                                    }
                                                >
                                                    <Trash2 aria-hidden="true" />
                                                </Button>
                                            </fieldset>
                                        ))}
                                    </section>
                                )}
                            </section>
                            <section
                                className="min-w-0 space-y-4 bg-muted/25 p-4 sm:p-6 lg:rounded-tr-lg"
                                aria-label="Warehouse preview"
                            >
                                <h2 className="font-semibold">
                                    Warehouse preview
                                </h2>
                                <div className="overflow-hidden rounded-lg border bg-card shadow-xs">
                                    <div className="flex items-center gap-3 border-b bg-muted/40 p-4">
                                        <span className="grid size-11 shrink-0 place-items-center rounded-md border bg-background text-primary">
                                            <WarehouseIcon
                                                aria-hidden="true"
                                                className="size-5"
                                            />
                                        </span>
                                        <div className="min-w-0 flex-1 wrap-anywhere">
                                            <p className="text-xs text-muted-foreground">
                                                {code.trim().toUpperCase() ||
                                                    'Warehouse code'}
                                            </p>
                                            <p className="font-semibold">
                                                {name.trim() ||
                                                    'Warehouse name'}
                                            </p>
                                        </div>
                                        {warehouse && (
                                            <span className="text-xs">
                                                <RecordStatus
                                                    archived={Boolean(
                                                        warehouse.archived_at,
                                                    )}
                                                />
                                            </span>
                                        )}
                                    </div>
                                    <dl className="px-4 py-3 text-sm">
                                        <dt className="text-xs text-muted-foreground">
                                            Manager
                                        </dt>
                                        <dd className="mt-1 font-medium wrap-anywhere">
                                            {managerName}
                                        </dd>
                                    </dl>
                                    <div className="space-y-2 border-t p-4">
                                        <h3 className="text-sm font-semibold">
                                            Storage locations
                                        </h3>
                                        {previewLocations.length === 0 ? (
                                            <p className="text-sm text-muted-foreground">
                                                No storage locations added yet.
                                            </p>
                                        ) : (
                                            <ul className="divide-y rounded-md border">
                                                {previewLocations
                                                    .slice(0, 4)
                                                    .map((location) => (
                                                        <li
                                                            key={location.id}
                                                            className="flex items-center gap-2 px-3 py-2 text-sm"
                                                        >
                                                            <MapPin
                                                                aria-hidden="true"
                                                                className="size-4 shrink-0 text-muted-foreground"
                                                            />
                                                            <div className="min-w-0 flex-1 wrap-anywhere">
                                                                <p className="font-medium">
                                                                    {location.name.trim() ||
                                                                        'Location name'}
                                                                </p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {location.code
                                                                        .trim()
                                                                        .toUpperCase() ||
                                                                        'Location code'}
                                                                </p>
                                                            </div>
                                                            {'is_transit' in
                                                                location && (
                                                                <span className="text-xs text-muted-foreground">
                                                                    {location.is_transit
                                                                        ? 'System transit'
                                                                        : 'archived_at' in
                                                                                location &&
                                                                            location.archived_at
                                                                          ? 'Archived'
                                                                          : ''}
                                                                </span>
                                                            )}
                                                        </li>
                                                    ))}
                                            </ul>
                                        )}
                                        {warehouse &&
                                            locations &&
                                            locations.total > 0 && (
                                                <a
                                                    href="#storage-locations"
                                                    className="text-sm font-medium underline-offset-4 hover:underline"
                                                >
                                                    View all {locations.total}{' '}
                                                    locations
                                                </a>
                                            )}
                                        {!warehouse && drafts.length > 4 && (
                                            <p className="text-xs text-muted-foreground">
                                                Showing 4 of {drafts.length}{' '}
                                                locations
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </section>
                        </div>
                        {Object.keys(errors).length > 0 && (
                            <div className="px-4 py-3 sm:px-6">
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
                <LocationsPanel
                    warehouse={warehouse}
                    locations={locations}
                    canManage={canManage}
                />
            )}
        </div>
    );
}

function LocationFields({
    details,
    position,
    focusCode = false,
    onChange,
    errors,
}: {
    details: LocationDetails;
    position?: number;
    focusCode?: boolean;
    onChange: (details: LocationDetails) => void;
    errors: Record<string, string>;
}) {
    const fieldName = (field: keyof LocationDetails) =>
        position === undefined ? field : `locations[${position}][${field}]`;
    const fieldError = (field: keyof LocationDetails) =>
        Boolean(
            errors[
                position === undefined
                    ? field
                    : `locations.${position}.${field}`
            ],
        );
    return (
        <>
            <Field
                label="Location code"
                name={fieldName('code')}
                autoFocus={focusCode}
                value={details.code}
                required
                maxLength={64}
                placeholder="e.g. A-01"
                onChange={(event) =>
                    onChange({ ...details, code: event.target.value })
                }
                aria-invalid={fieldError('code')}
            />
            <Field
                label="Location name"
                name={fieldName('name')}
                value={details.name}
                required
                maxLength={255}
                placeholder="e.g. Packing stock"
                onChange={(event) =>
                    onChange({ ...details, name: event.target.value })
                }
                aria-invalid={fieldError('name')}
            />
        </>
    );
}

function LocationsPanel({
    warehouse,
    locations,
    canManage,
}: {
    warehouse: Warehouse;
    locations: Page<Location>;
    canManage: boolean;
}) {
    const [editor, setEditor] = useState<'new' | number | null>(null);
    const selected = locations.data.find(({ id }) => id === editor);
    return (
        <section
            id="storage-locations"
            className="space-y-4"
            aria-labelledby="storage-locations-heading"
        >
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h2
                    id="storage-locations-heading"
                    className="text-lg font-semibold"
                >
                    Storage locations
                </h2>
                {canManage && (
                    <Button type="button" onClick={() => setEditor('new')}>
                        <Plus aria-hidden="true" /> Add location
                    </Button>
                )}
            </header>
            {warehouse.archived_at && (
                <p className="text-sm text-muted-foreground">
                    Locations in this warehouse are unavailable for new work.
                </p>
            )}
            {canManage &&
                (editor === 'new' ||
                    (selected &&
                        !selected.archived_at &&
                        !selected.is_transit)) && (
                    <LocationEditor
                        key={editor}
                        warehouse={warehouse}
                        location={selected}
                        onClose={() => setEditor(null)}
                    />
                )}
            <div className="overflow-hidden rounded-lg border bg-card">
                {locations.data.length ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b bg-muted/50">
                                <tr>
                                    <th scope="col" className="p-3">
                                        Code
                                    </th>
                                    <th scope="col" className="p-3">
                                        Location
                                    </th>
                                    <th scope="col" className="p-3">
                                        Status
                                    </th>
                                    {canManage && (
                                        <th scope="col" className="p-3">
                                            Actions
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {locations.data.map((location) => (
                                    <tr key={location.id}>
                                        <td className="p-3 font-medium">
                                            {location.code}
                                        </td>
                                        <td className="p-3">{location.name}</td>
                                        <td className="p-3">
                                            {location.is_transit ? (
                                                'System transit'
                                            ) : (
                                                <RecordStatus
                                                    archived={Boolean(
                                                        location.archived_at,
                                                    )}
                                                />
                                            )}
                                        </td>
                                        {canManage && (
                                            <td className="p-3">
                                                {location.is_transit ||
                                                location.archived_at ? (
                                                    <span className="text-muted-foreground">
                                                        —
                                                    </span>
                                                ) : (
                                                    <div className="flex gap-2">
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            aria-label={`Edit ${location.name}`}
                                                            onClick={() =>
                                                                setEditor(
                                                                    location.id,
                                                                )
                                                            }
                                                        >
                                                            <Pencil aria-hidden="true" />{' '}
                                                            Edit
                                                        </Button>
                                                        <DeleteRecordButton
                                                            action={archiveLocation(
                                                                {
                                                                    warehouse:
                                                                        warehouse.id,
                                                                    location:
                                                                        location.id,
                                                                },
                                                            )}
                                                            recordType="location"
                                                            name={location.name}
                                                        />
                                                    </div>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="p-4 text-sm text-muted-foreground">
                        No storage locations found.
                    </p>
                )}
                <Pages page={locations} />
            </div>
        </section>
    );
}

function LocationEditor({
    warehouse,
    location,
    onClose,
}: {
    warehouse: Warehouse;
    location?: Location;
    onClose: () => void;
}) {
    const [details, setDetails] = useState({
        code: location?.code ?? '',
        name: location?.name ?? '',
    });
    return (
        <Form
            action={
                location
                    ? updateLocation({
                          warehouse: warehouse.id,
                          location: location.id,
                      })
                    : storeLocation(warehouse.id)
            }
            errorBag={`location-${location?.id ?? 'new'}`}
            options={{ preserveScroll: true }}
            disableWhileProcessing
            onSuccess={onClose}
            className="rounded-lg border bg-card"
        >
            {({ errors, processing }) => (
                <>
                    <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                        <section className="space-y-4">
                            <h3 className="font-semibold">
                                {location
                                    ? 'Edit storage location'
                                    : 'Add storage location'}
                            </h3>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <LocationFields
                                    details={details}
                                    focusCode
                                    onChange={setDetails}
                                    errors={errors}
                                />
                            </div>
                            <Errors errors={errors} />
                        </section>
                        <section
                            aria-label="Storage location preview"
                            className="space-y-3 rounded-lg border bg-muted/25 p-4"
                        >
                            <h3 className="text-sm font-semibold">
                                Storage location preview
                            </h3>
                            <div className="flex items-center gap-3">
                                <span className="grid size-9 shrink-0 place-items-center rounded-md border bg-background text-primary">
                                    <MapPin
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </span>
                                <div className="min-w-0 text-sm wrap-anywhere">
                                    <p className="font-medium">
                                        {details.name.trim() || 'Location name'}
                                    </p>
                                    <p className="text-muted-foreground">
                                        {warehouse.code} /{' '}
                                        {details.code.trim().toUpperCase() ||
                                            'Location code'}
                                    </p>
                                </div>
                            </div>
                        </section>
                    </div>
                    <div className="flex flex-wrap justify-end gap-2 border-t px-4 py-3 sm:px-6">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={processing}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {location ? 'Save location' : 'Add location'}
                        </Button>
                    </div>
                </>
            )}
        </Form>
    );
}
