import { Form } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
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

export function DeleteRecordButton({
    action,
    recordType,
    name,
}: {
    action: { url: string; method: 'patch' };
    recordType: 'product' | 'warehouse' | 'location';
    name: string;
}) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="hover:text-destructive"
                    aria-label={`Delete ${name}`}
                >
                    <Trash2 aria-hidden="true" />
                    Delete
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Delete {name}?</DialogTitle>
                    <DialogDescription>
                        StockWise will archive this {recordType} and keep its
                        inventory history.
                    </DialogDescription>
                </DialogHeader>
                <Form
                    action={action}
                    errorBag={`delete-${action.url}`}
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
                                    Delete {recordType}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
