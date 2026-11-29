import { usePage } from '@inertiajs/react';
import { History, LayoutGrid, ShieldCheck, Users } from 'lucide-react';
import { dashboard } from '@/routes';
import { index as audit } from '@/routes/admin/audit';
import { index as roles } from '@/routes/admin/roles';
import { index as users } from '@/routes/admin/users';
import type { NavItem } from '@/types';

export function useApplicationNavigation(): NavItem[] {
    const { can } = usePage().props.auth;
    const items: NavItem[] = [
        { title: 'Dashboard', href: dashboard(), icon: LayoutGrid },
    ];

    if (can.viewUsers)
        items.push({ title: 'Users', href: users(), icon: Users });
    if (can.viewRoles)
        items.push({ title: 'Roles', href: roles(), icon: ShieldCheck });
    if (can.viewAudit)
        items.push({ title: 'Audit history', href: audit(), icon: History });

    return items;
}
