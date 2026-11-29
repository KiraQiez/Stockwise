import { Form, Head } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import {
    Errors,
    Field,
    Pages,
    selectClass,
} from '@/features/identity/admin-controls';
import type { Page } from '@/features/identity/admin-controls';
import { index } from '@/routes/admin/audit';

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
}) {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Audit history" />
            <h1 className="text-2xl font-semibold">Audit history</h1>
            <Form {...index.form()} className="flex flex-wrap items-end gap-3">
                {({ errors }) => (
                    <>
                        <Field
                            label="Actor ID"
                            name="actor"
                            type="number"
                            min={1}
                            defaultValue={filters.actor}
                        />
                        <label className="grid gap-2 text-sm">
                            Action
                            <select
                                className={selectClass}
                                name="action"
                                defaultValue={filters.action ?? ''}
                            >
                                <option value="">All actions</option>
                                {actions.map((action) => (
                                    <option key={action} value={action}>
                                        {action}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="grid gap-2 text-sm">
                            Subject type
                            <select
                                className={selectClass}
                                name="subject_type"
                                defaultValue={filters.subject_type ?? ''}
                            >
                                <option value="">All types</option>
                                <option value="user">User</option>
                                <option value="role">Role</option>
                            </select>
                        </label>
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
                        <Button type="submit" variant="outline">
                            Filter
                        </Button>
                        <Errors errors={errors} />
                    </>
                )}
            </Form>
            <div className="overflow-hidden rounded-lg border">
                {records.data.length === 0 ? (
                    <p className="p-3 text-sm text-muted-foreground">
                        No records match these filters.
                    </p>
                ) : (
                    <ul className="divide-y">
                        {records.data.map((record) => (
                            <li key={record.id} className="p-4">
                                <details>
                                    <summary className="cursor-pointer text-sm">
                                        <span className="font-medium">
                                            {record.action}
                                        </span>{' '}
                                        · {record.actor_name ?? 'System'}{' '}
                                        {record.actor_id
                                            ? '#' + record.actor_id
                                            : ''}{' '}
                                        · {record.subject_type} #
                                        {record.subject_id} ·{' '}
                                        <time dateTime={record.occurred_at}>
                                            {new Date(
                                                record.occurred_at,
                                            ).toLocaleString()}
                                        </time>
                                    </summary>
                                    <dl className="mt-3 space-y-1 text-sm break-words text-muted-foreground">
                                        <div>
                                            <dt className="inline font-medium">
                                                Operation{' '}
                                            </dt>
                                            <dd className="inline">
                                                {record.operation_id}
                                            </dd>
                                        </div>
                                        {Object.entries(record.details).map(
                                            ([key, value]) => (
                                                <div key={key}>
                                                    <dt className="inline font-medium">
                                                        {key.replaceAll(
                                                            '_',
                                                            ' ',
                                                        )}{' '}
                                                    </dt>
                                                    <dd className="inline">
                                                        {Array.isArray(value)
                                                            ? value.join(
                                                                  ', ',
                                                              ) || 'None'
                                                            : String(value)}
                                                    </dd>
                                                </div>
                                            ),
                                        )}
                                    </dl>
                                </details>
                            </li>
                        ))}
                    </ul>
                )}
                <Pages page={records} />
            </div>
        </div>
    );
}
