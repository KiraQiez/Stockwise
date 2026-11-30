import { Link } from '@inertiajs/react';
import { Ellipsis } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import {
    Field,
    FilterSelect,
    Pages,
    TableFilters,
} from '@/features/identity/admin-controls';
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
    warehouse_code: string;
    is_transit: boolean;
    countable: boolean;
    on_hand: string;
    reserved: string;
    available: string | null;
};

export default function Inventory({
    balances,
    filters,
    warehouses,
    canReceive,
    canDispatch,
    canAdjust,
    canCount,
}: {
    balances: Page<Balance>;
    filters: { search?: string; warehouse?: number };
    warehouses: { id: number; code: string; name: string }[];
    canReceive: boolean;
    canDispatch: boolean;
    canAdjust: boolean;
    canCount: boolean;
}) {
    return (
        <InventoryFrame
            title="Stock balances"
            action={
                <div className="flex flex-wrap items-center gap-2">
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
                action={index.url()}
                sorting={{ sort: 'sku', direction: 'asc' }}
                sortOptions={[]}
            >
                <Field
                    name="search"
                    type="search"
                    label="Search inventory"
                    placeholder="SKU, product or location"
                    defaultValue={filters.search}
                />
                <FilterSelect
                    name="warehouse"
                    label="Warehouse"
                    allLabel="All warehouses"
                    defaultValue={
                        filters.warehouse
                            ? String(filters.warehouse)
                            : undefined
                    }
                    options={warehouses.map((w) => ({
                        value: String(w.id),
                        label: `${w.code} · ${w.name}`,
                    }))}
                />
            </TableFilters>
            <div className="overflow-hidden rounded-lg border bg-card">
                <InventoryTable
                    headings={[
                        'Product',
                        'Location',
                        'On hand',
                        'Reserved',
                        'Available',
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
                                {balance.warehouse_code} /{' '}
                                {balance.location_code}
                            </td>
                            <td className="tabular-nums">
                                {quantity(balance.on_hand)}
                            </td>
                            <td className="tabular-nums">
                                {quantity(balance.reserved)}
                            </td>
                            <td className="tabular-nums">
                                {balance.available === null
                                    ? 'In transit'
                                    : quantity(balance.available)}
                            </td>
                            <td>
                                <div className="flex gap-2">
                                    <Button asChild variant="outline" size="sm">
                                        <Link
                                            href={history({
                                                query: {
                                                    product: balance.product_id,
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
        </InventoryFrame>
    );
}
