import { Form } from '@inertiajs/react';
import { Archive, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Errors } from '@/features/identity/admin-controls';

export function RecordStatus({ archived }: { archived: boolean }) {
    return (
        <span
            className={
                archived
                    ? 'inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground'
                    : 'inline-flex rounded-full bg-success-surface px-2.5 py-0.5 text-xs font-medium text-success'
            }
        >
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

export function RecordArchiveButton({
    action,
    recordType,
    name,
    verb = 'Archive',
}: {
    action: { url: string; method: 'patch' };
    recordType: 'product' | 'warehouse' | 'location' | 'category' | 'unit';
    verb?: 'Archive' | 'Delete';
    name: string;
}) {
    const [open, setOpen] = useState(false);
    const Icon = verb === 'Delete' ? Trash2 : Archive;
    const isReference = recordType === 'category' || recordType === 'unit';

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="hover:text-destructive"
                    aria-label={`${verb} ${name}`}
                >
                    <Icon aria-hidden="true" />
                    {verb}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {verb} {name}?
                    </DialogTitle>
                    <DialogDescription>
                        StockWise will archive this {recordType}.{' '}
                        {isReference
                            ? 'Products already using it will keep their assignment.'
                            : 'Its inventory history will be kept.'}
                    </DialogDescription>
                </DialogHeader>
                <Form
                    action={action}
                    errorBag={`archive-${action.url}`}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="space-y-4"
                >
                    {({ errors, processing }) => (
                        <>
                            <Errors errors={errors} />
                            <DialogFooter>
                                <DialogClose asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={processing}
                                    >
                                        Cancel
                                    </Button>
                                </DialogClose>
                                <Button
                                    type="submit"
                                    variant="destructive"
                                    disabled={processing}
                                >
                                    {verb} {recordType}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
