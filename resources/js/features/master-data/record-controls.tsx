import { Form } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Errors } from '@/features/identity/admin-controls';

export function RecordStatus({ archived }: { archived: boolean }) {
    return (
        <span className={archived ? 'text-muted-foreground' : 'font-medium'}>
            {archived ? 'Archived' : 'Active'}
        </span>
    );
}

export function ArchiveRecord({
    action,
    label,
}: {
    action: { url: string; method: 'patch' };
    label: string;
}) {
    return (
        <Form
            action={action}
            errorBag={`archive-${action.url}`}
            options={{ preserveScroll: true }}
            onBefore={() => window.confirm(`Archive ${label}?`)}
            className="space-y-3 rounded-lg border bg-card p-4"
        >
            {({ errors, processing }) => (
                <>
                    <Errors errors={errors} />
                    <Button
                        type="submit"
                        variant="destructive"
                        disabled={processing}
                    >
                        Archive {label}
                    </Button>
                </>
            )}
        </Form>
    );
}
