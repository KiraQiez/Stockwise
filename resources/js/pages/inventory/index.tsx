import { Link } from '@inertiajs/react';
import { Ellipsis, Eye, Pencil } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/ui/button';
import { Field, Pages, TableFilters } from '@/features/identity/admin-controls';
import type { Page } from '@/features/identity/admin-controls';
import {
    InventoryFrame,
    InventoryTable,
    quantity,
} from '@/features/inventory/controls';
import {
    history,
    index,
    posting,
    reconciliation,
    reservations,
} from '@/routes/inventory';

import { edit } from '@/routes/inventory/balances';

type LocationBalance = {
    id: number;
    location_id: number;
    code: string;
    on_hand: string;
    reserved: string;
    available: string;
};

type Balance = {
    id: number;
    sku: string;
    name: string;
    unit_code: string;
    maximum: string | null;
    capacity_percentage: string | null;
    on_hand: string;
    reserved: string;
    available: string;
    locations: LocationBalance[];
};

type Warehouse = {
    id: number;
    code: string;
    name: string;
    archived_at: string | null;
};
type WarehouseSummary = Warehouse & {
    capacity_percentage: string | null;
    products_with_maximum: number;
};

function CapacityBar({ percentage }: { percentage: string }) {
    const capacity = Number(percentage);
    const fill = Math.min(capacity, 100);
    const over = capacity > 100;

    return (
        <div className="grid max-w-xs min-w-28 gap-1.5">
            <span className="text-sm font-semibold tabular-nums">
                {capacity}%
            </span>
            <div
                role="progressbar"
                aria-label="Capacity used"
                aria-valuenow={fill}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuetext={`${capacity}% used`}
                className="h-2 overflow-hidden rounded-full bg-muted"
            >
                <div
                    className={
                        over
                            ? 'h-full rounded-full bg-amber-600 dark:bg-amber-400'
                            : 'h-full rounded-full bg-primary'
                    }
                    style={{ width: `${fill}%` }}
                />
            </div>
        </div>
    );
}

export default function Inventory({
    balances,
    warehouse,
    filters,
    warehouses,
    canReceive,
    canDispatch,
    canAdjust,
    canCount,
    canEditCapacity,
}: {
    balances: Page<Balance> | null;
    warehouse: Warehouse | null;
    filters: { search?: string; warehouse?: number };
    warehouses: Page<WarehouseSummary> | null;
    canReceive: boolean;
    canDispatch: boolean;
    canAdjust: boolean;
    canCount: boolean;
    canEditCapacity: boolean;
}) {
    return (
        <InventoryFrame
            title={warehouse ? warehouse.name : 'Stock balances'}
            description={warehouse?.code}
            action={
                <div className="flex flex-wrap items-center gap-2">
                    {warehouse && <BackButton href={index()} />}
                    {canReceive && (
                        <Button asChild>
                            <Link
                                href={posting({ query: { kind: 'receive' } })}
                            >
                                Receive stock
                            </Link>
                        </Button>
                    )}
                    {canDispatch && (
                        <Button
                            asChild
                            variant={canReceive ? 'outline' : 'default'}
                        >
                            <Link
                                href={posting({ query: { kind: 'dispatch' } })}
                            >
                                Dispatch stock
                            </Link>
                        </Button>
                    )}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline">
                                <Ellipsis aria-hidden="true" /> More
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            {canAdjust && (
                                <DropdownMenuItem asChild>
                                    <Link
                                        href={posting({
                                            query: { kind: 'adjust' },
                                        })}
                                    >
                                        Adjust stock
                                    </Link>
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuItem asChild>
                                <Link href={reservations()}>Reservations</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                                <Link href={reconciliation()}>
                                    Stock checks
                                </Link>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            }
        >
            <TableFilters
                key={warehouse?.id ?? 'overview'}
                action={index.url({ query: { warehouse: warehouse?.id } })}
                sorting={{ sort: warehouse ? 'sku' : 'code', direction: 'asc' }}
                sortOptions={[]}
            >
                <Field
                    name="search"
                    type="search"
                    label={warehouse ? 'Search stock' : 'Search warehouses'}
                    placeholder={
                        warehouse
                            ? 'SKU, product or location'
                            : 'Warehouse code or name'
                    }
                    defaultValue={filters.search}
                />
            </TableFilters>
            {warehouses && (
                <div className="overflow-hidden rounded-lg border bg-card">
                    <InventoryTable
                        headings={['Warehouse', 'Capacity used', 'Actions']}
                        empty={
                            !warehouses.data.length
                                ? 'No warehouses match your search.'
                                : undefined
                        }
                    >
                        {warehouses.data.map((item) => (
                            <tr key={item.id}>
                                <td>
                                    <p className="font-medium">{item.name}</p>
                                    <p className="text-muted-foreground">
                                        {item.code}
                                        {item.archived_at ? ' · Archived' : ''}
                                    </p>
                                </td>
                                <td>
                                    {item.capacity_percentage === null ? (
                                        <span className="text-muted-foreground">
                                            No maximums set
                                        </span>
                                    ) : (
                                        <>
                                            <CapacityBar
                                                percentage={
                                                    item.capacity_percentage
                                                }
                                            />
                                            <p className="mt-2 text-xs text-muted-foreground">
                                                Average across{' '}
                                                {item.products_with_maximum}{' '}
                                                {item.products_with_maximum ===
                                                1
                                                    ? 'product'
                                                    : 'products'}{' '}
                                                with a maximum
                                            </p>
                                        </>
                                    )}
                                </td>
                                <td>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            asChild
                                            variant="outline"
                                            size="sm"
                                        >
                                            <Link
                                                href={index({
                                                    query: {
                                                        warehouse: item.id,
                                                    },
                                                })}
                                                aria-label={`View ${item.name}`}
                                            >
                                                <Eye aria-hidden="true" /> View
                                            </Link>
                                        </Button>
                                        {canEditCapacity &&
                                            !item.archived_at && (
                                                <Button
                                                    asChild
                                                    variant="outline"
                                                    size="sm"
                                                >
                                                    <Link
                                                        href={edit(item.id)}
                                                        aria-label={`Edit ${item.name}`}
                                                    >
                                                        <Pencil aria-hidden="true" />{' '}
                                                        Edit
                                                    </Link>
                                                </Button>
                                            )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </InventoryTable>
                    <Pages page={warehouses} />
                </div>
            )}
            {balances && (
                <div className="overflow-hidden rounded-lg border bg-card">
                    <InventoryTable
                        headings={[
                            'Product',
                            'Current stock',
                            'Max capacity',
                            'Capacity used',
                            'Reserved',
                            'Available',
                            'Locations',
                        ]}
                        empty={
                            !balances.data.length
                                ? 'No stock balances match these filters.'
                                : undefined
                        }
                    >
                        {balances.data.map((product) => (
                            <tr key={product.id}>
                                <td>
                                    <p className="font-medium">
                                        {product.name}
                                    </p>
                                    <p className="text-muted-foreground">
                                        {product.sku}
                                    </p>
                                </td>
                                <td className="whitespace-nowrap tabular-nums">
                                    {quantity(product.on_hand)}{' '}
                                    {product.unit_code}
                                </td>
                                <td className="whitespace-nowrap tabular-nums">
                                    {product.maximum === null
                                        ? 'Not set'
                                        : `${quantity(product.maximum)} ${product.unit_code}`}
                                </td>
                                <td>
                                    {product.capacity_percentage === null ? (
                                        '—'
                                    ) : (
                                        <CapacityBar
                                            percentage={
                                                product.capacity_percentage
                                            }
                                        />
                                    )}
                                </td>
                                <td className="whitespace-nowrap tabular-nums">
                                    {quantity(product.reserved)}{' '}
                                    {product.unit_code}
                                </td>
                                <td className="whitespace-nowrap tabular-nums">
                                    {quantity(product.available)}{' '}
                                    {product.unit_code}
                                </td>
                                <td>
                                    {product.locations.length ? (
                                        <details className="min-w-28">
                                            <summary className="cursor-pointer font-medium">
                                                View locations
                                            </summary>
                                            <ul className="mt-2 space-y-2">
                                                {product.locations.map(
                                                    (location) => (
                                                        <li
                                                            key={location.id}
                                                            className="space-y-2 rounded-md border p-2"
                                                        >
                                                            <p className="font-medium">
                                                                {location.code}
                                                            </p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {quantity(
                                                                    location.on_hand,
                                                                )}{' '}
                                                                {
                                                                    product.unit_code
                                                                }{' '}
                                                                on hand ·{' '}
                                                                {quantity(
                                                                    location.available,
                                                                )}{' '}
                                                                available
                                                            </p>
                                                            <div className="flex flex-wrap gap-2">
                                                                <Button
                                                                    asChild
                                                                    variant="outline"
                                                                    size="sm"
                                                                >
                                                                    <Link
                                                                        href={history(
                                                                            {
                                                                                query: {
                                                                                    product:
                                                                                        product.id,
                                                                                    location:
                                                                                        location.location_id,
                                                                                },
                                                                            },
                                                                        )}
                                                                    >
                                                                        View
                                                                        ledger
                                                                    </Link>
                                                                </Button>
                                                                {canCount &&
                                                                    !warehouse?.archived_at && (
                                                                        <Button
                                                                            asChild
                                                                            variant="outline"
                                                                            size="sm"
                                                                        >
                                                                            <Link
                                                                                href={posting(
                                                                                    {
                                                                                        query: {
                                                                                            level: location.id,
                                                                                        },
                                                                                    },
                                                                                )}
                                                                            >
                                                                                Count
                                                                                stock
                                                                            </Link>
                                                                        </Button>
                                                                    )}
                                                            </div>
                                                        </li>
                                                    ),
                                                )}
                                            </ul>
                                        </details>
                                    ) : (
                                        '—'
                                    )}
                                </td>
                            </tr>
                        ))}
                    </InventoryTable>
                    <Pages page={balances} />
                </div>
            )}
        </InventoryFrame>
    );
}
