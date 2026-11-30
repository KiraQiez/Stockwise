import { Head } from '@inertiajs/react';
import {
    Field,
    Pages,
    FilterSelect,
    SortHeader,
    TableFilters,
} from '@/features/identity/admin-controls';
import type { Page, Sorting } from '@/features/identity/admin-controls';
import { index } from '@/routes/admin/audit';

const columns = [
    { value: 'action', label: 'Action' },
    { value: 'actor_id', label: 'Actor ID' },
    { value: 'subject_id', label: 'Subject ID' },
    { value: 'occurred_at', label: 'Date' },
];

type AuditRecord = {
    id: number;
    actor_id: number | null;
    actor_name: string | null;
    action: string;
    subject_type: string;
    subject_id: number;
    operation_id: string;
    occurred_at: string;
    details: Record<string, boolean | number[]>;
};

export default function Audit({
    records,
    filters,
    actions,
    sorting,
}: {
    records: Page<AuditRecord>;
    filters: {
        actor?: number;
        action?: string;
        subject_type?: string;
        subject?: number;
        from?: string;
        through?: string;
    };
    actions: string[];
    sorting: Sorting;
}) {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Audit history" />
            <h1 className="text-2xl font-semibold">Audit history</h1>
            <TableFilters
                action={index.url()}
                perPage={records.per_page}
                sorting={sorting}
                sortOptions={columns}
            >
                <FilterSelect
                    name="action"
                    label="Action"
                    allLabel="All actions"
                    defaultValue={filters.action}
                    options={actions.map((action) => ({
                        value: action,
                        label: action,
                    }))}
                />
                <Field
                    label="Actor ID"
                    name="actor"
                    type="number"
                    min={1}
                    defaultValue={filters.actor}
                />
                <FilterSelect
                    name="subject_type"
                    label="Subject type"
                    allLabel="All types"
                    defaultValue={filters.subject_type}
                    options={[
                        { value: 'user', label: 'User' },
                        { value: 'role', label: 'Role' },
                    ]}
                />
                <Field
                    label="Subject ID"
                    name="subject"
                    type="number"
                    min={1}
                    defaultValue={filters.subject}
                />
                <Field
                    label="From"
                    name="from"
                    type="date"
                    defaultValue={filters.from}
                />
                <Field
                    label="Through"
                    name="through"
                    type="date"
                    defaultValue={filters.through}
                />
            </TableFilters>
            <div className="overflow-hidden rounded-lg border">
                {records.data.length === 0 ? (
                    <p className="p-3 text-sm text-muted-foreground">
                        No records match these filters.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b bg-muted/50">
                                <tr>
                                    {columns.map((column) => (
                                        <SortHeader
                                            key={column.value}
                                            column={column}
                                            sorting={sorting}
                                        />
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {records.data.map((record) => (
                                    <tr key={record.id} className="align-top">
                                        <td className="p-3">
                                            <details>
                                                <summary className="cursor-pointer font-medium">
                                                    {record.action}
                                                </summary>
                                                <dl className="mt-3 space-y-1 text-sm break-words text-muted-foreground">
                                                    <div>
                                                        <dt className="inline font-medium">
                                                            Operation{' '}
                                                        </dt>
                                                        <dd className="inline">
                                                            {
                                                                record.operation_id
                                                            }
                                                        </dd>
                                                    </div>
                                                    {Object.entries(
                                                        record.details,
                                                    ).map(([key, value]) => (
                                                        <div key={key}>
                                                            <dt className="inline font-medium">
                                                                {key.replaceAll(
                                                                    '_',
                                                                    ' ',
                                                                )}{' '}
                                                            </dt>
                                                            <dd className="inline">
                                                                {Array.isArray(
                                                                    value,
                                                                )
                                                                    ? value.join(
                                                                          ', ',
                                                                      ) ||
                                                                      'None'
                                                                    : String(
                                                                          value,
                                                                      )}
                                                            </dd>
                                                        </div>
                                                    ))}
                                                </dl>
                                            </details>
                                        </td>
                                        <td className="p-3">
                                            {record.actor_name ??
                                                (record.actor_id
                                                    ? 'Unknown user'
                                                    : 'System')}
                                            {record.actor_id &&
                                                ' #' + record.actor_id}
                                        </td>
                                        <td className="p-3">
                                            {record.subject_type} #
                                            {record.subject_id}
                                        </td>
                                        <td className="p-3">
                                            <time dateTime={record.occurred_at}>
                                                {new Date(
                                                    record.occurred_at,
                                                ).toLocaleString()}
                                            </time>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <Pages page={records} />
            </div>
        </div>
    );
}
