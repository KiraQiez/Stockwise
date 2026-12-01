import { Link } from '@inertiajs/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Pages } from '@/features/identity/admin-controls';
import type { Page } from '@/features/identity/admin-controls';
import { InventoryFrame, InventoryTable } from '@/features/inventory/controls';
import { create, show } from '@/routes/inventory/transfers';

export type Transfer = {
    id: number;
    entered_by: string;
    transfer_date: string;
    reason: string | null;
    source_warehouse: string;
    source_code: string;
    destination_warehouse: string;
    destination_code: string;
    status: 'draft' | 'in_transit' | 'closed' | 'cancelled';
};

export function TransferStatus({ status }: { status: Transfer['status'] }) {
    const labels = {
        draft: 'Draft',
        in_transit: 'In transit',
        closed: 'Closed',
        cancelled: 'Cancelled',
    };

    return (
        <Badge variant={status === 'in_transit' ? 'secondary' : 'outline'}>
            {labels[status]}
        </Badge>
    );
}

export default function Transfers({
    transfers,
    canCreate,
}: {
    transfers: Page<Transfer>;
    canCreate: boolean;
}) {
    return (
        <InventoryFrame
            title="Transfers"
            action={
                canCreate && (
                    <Button asChild>
                        <Link href={create()}>Create transfer</Link>
                    </Button>
                )
            }
        >
            <div className="overflow-hidden rounded-lg border bg-card">
                <InventoryTable
                    headings={[
                        'Transfer',
                        'Date',
                        'Source',
                        'Destination',
                        'Status',
                    ]}
                    empty={
                        !transfers.data.length
                            ? 'No transfers recorded.'
                            : undefined
                    }
                >
                    {transfers.data.map((row) => (
                        <tr key={row.id}>
                            <td>
                                <Link
                                    href={show(row.id)}
                                    className="font-medium underline-offset-4 hover:underline"
                                >
                                    #{row.id}
                                </Link>
                            </td>
                            <td className="whitespace-nowrap">
                                <time dateTime={row.transfer_date}>
                                    {row.transfer_date}
                                </time>
                            </td>
                            <td className="whitespace-nowrap">
                                {row.source_warehouse} / {row.source_code}
                            </td>
                            <td className="whitespace-nowrap">
                                {row.destination_warehouse} /{' '}
                                {row.destination_code}
                            </td>
                            <td>
                                <TransferStatus status={row.status} />
                            </td>
                        </tr>
                    ))}
                </InventoryTable>
                <Pages page={transfers} />
            </div>
        </InventoryFrame>
    );
}
