import { useId } from 'react';
import type { ComponentProps } from 'react';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { RoleOption } from '@/features/identity/admin-controls';

export default function UserRoleSelect({
    roles,
    ...props
}: Pick<
    ComponentProps<typeof Select>,
    'name' | 'required' | 'value' | 'onValueChange'
> & {
    roles: RoleOption[];
}) {
    const id = useId();

    return (
        <div className="grid gap-2">
            <Label htmlFor={id}>Role</Label>
            <Select {...props} disabled={roles.length === 0}>
                <SelectTrigger
                    id={id}
                    className="w-full bg-background"
                    aria-describedby={id + '-description'}
                >
                    <SelectValue
                        placeholder={
                            roles.length
                                ? 'Select a role'
                                : 'No roles available'
                        }
                    />
                </SelectTrigger>
                <SelectContent
                    align="start"
                    avoidCollisions
                    collisionPadding={12}
                >
                    {roles.map((role) => (
                        <SelectItem key={role.id} value={String(role.id)}>
                            {role.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <p
                id={id + '-description'}
                className="text-sm text-muted-foreground"
            >
                The selected role determines this user’s permissions.
            </p>
        </div>
    );
}
