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
import type { ManagedRole } from '@/features/identity/admin-controls';
import { destroy } from '@/routes/admin/roles';

export default function DeleteRole({ role }: { role: ManagedRole }) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="bg-transparent text-muted-foreground shadow-none hover:text-destructive"
                    aria-label={`Delete ${role.name}`}
                >
                    <Trash2 aria-hidden="true" />
                    Delete
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Delete {role.name}?</DialogTitle>
                    <DialogDescription>
                        This permanently deletes the role and removes its
                        permission grants.
                    </DialogDescription>
                </DialogHeader>
                <Form
                    {...destroy.form(role.id)}
                    errorBag={`deleteRole-${role.id}`}
                    onSuccess={() => setOpen(false)}
                    className="space-y-4"
                >
                    {({ errors, processing }) => (
                        <>
                            <Errors errors={errors} />
                            <DialogFooter>
                                <DialogClose asChild>
                                    <Button type="button" variant="outline">
                                        Cancel
                                    </Button>
                                </DialogClose>
                                <Button
                                    type="submit"
                                    variant="destructive"
                                    disabled={processing}
                                >
                                    Delete role
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
