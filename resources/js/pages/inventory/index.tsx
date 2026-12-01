import { Link } from '@inertiajs/react';
import { ArrowRight, Ellipsis } from 'lucide-react';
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

type Balance = {
    id: number;
    product_id: number;
    location_id: number;
    sku: string;
    product_name: string;
    location_code: string;
    unit_code: string;
    maximum: string | null;
    capacity_percentage: string | null;
    warehouse_on_hand: string | null;
    countable: boolean;
    on_hand: string;
    reserved: string;
    available: string;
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
                aria-label="Warehouse capacity used"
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
}: {
    balances: Page<Balance> | null;
    warehouse: Warehouse | null;
    filters: { search?: string; warehouse?: number };
    warehouses: Page<WarehouseSummary> | null;
    canReceive: boolean;
    canDispatch: boolean;
    canAdjust: boolean;
    canCount: boolean;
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
                                    <Button asChild variant="outline" size="sm">
                                        <Link
                                            href={index({
                                                query: { warehouse: item.id },
                                            })}
                                            aria-label={`View ${item.name}`}
                                        >
                                            View{' '}
                                            <ArrowRight aria-hidden="true" />
                                        </Link>
                                    </Button>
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
                            'Location',
                            'On hand',
                            'Reserved',
                            'Available',
                            'Product capacity',
                            'Actions',
                        ]}
                        empty={
                            balances.data.length === 0
                                ? 'No stock balances match these filters.'
                                : undefined
                        }
                    >
                        {balances.data.map((balance) => (
                            <tr key={balance.id}>
                                <td>
                                    <strong>{balance.sku}</strong>
                                    <div className="text-muted-foreground">
                                        {balance.product_name}
                                    </div>
                                </td>
                                <td className="whitespace-nowrap">
                                    {balance.location_code}
                                </td>
                                <td className="tabular-nums">
                                    {quantity(balance.on_hand)}{' '}
                                    {balance.unit_code}
                                </td>
                                <td className="tabular-nums">
                                    {quantity(balance.reserved)}{' '}
                                    {balance.unit_code}
                                </td>
                                <td className="tabular-nums">
                                    {quantity(balance.available)}{' '}
                                    {balance.unit_code}
                                </td>
                                <td>
                                    {balance.capacity_percentage !== null &&
                                    balance.maximum !== null &&
                                    balance.warehouse_on_hand !== null ? (
                                        <>
                                            <CapacityBar
                                                percentage={
                                                    balance.capacity_percentage
                                                }
                                            />
                                            <p className="mt-1 text-xs whitespace-nowrap text-muted-foreground">
                                                {quantity(
                                                    balance.warehouse_on_hand,
                                                )}{' '}
                                                / {quantity(balance.maximum)}{' '}
                                                {balance.unit_code} in warehouse
                                            </p>
                                        </>
                                    ) : (
                                        <span className="text-muted-foreground">
                                            No maximum set
                                        </span>
                                    )}
                                </td>
                                <td>
                                    <div className="flex gap-2">
                                        <Button
                                            asChild
                                            variant="outline"
                                            size="sm"
                                        >
                                            <Link
                                                href={history({
                                                    query: {
                                                        product:
                                                            balance.product_id,
                                                        location:
                                                            balance.location_id,
                                                    },
                                                })}
                                            >
                                                View ledger
                                            </Link>
                                        </Button>
                                        {canCount && balance.countable && (
                                            <Button
                                                asChild
                                                variant="outline"
                                                size="sm"
                                            >
                                                <Link
                                                    href={posting({
                                                        query: {
                                                            level: balance.id,
                                                        },
                                                    })}
                                                >
                                                    Count stock
                                                </Link>
                                            </Button>
                                        )}
                                    </div>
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
