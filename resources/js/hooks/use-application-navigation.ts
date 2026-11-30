import { usePage } from '@inertiajs/react';
import { LayoutGrid, ShieldCheck } from 'lucide-react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { dashboard } from '@/routes';
import { index as roles } from '@/routes/admin/roles';
import { index as users } from '@/routes/admin/users';
import type { NavItem } from '@/types';

export function useApplicationNavigation(): NavItem[] {
    const { can } = usePage().props.auth;
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const items: NavItem[] = [
        { title: 'Dashboard', href: dashboard(), icon: LayoutGrid },
    ];

    if (can.viewUsers || can.viewRoles) {
        items.push({
            title: 'Access & Permission',
            href: can.viewUsers ? users() : roles(),
            icon: ShieldCheck,
            isActive:
                isCurrentOrParentUrl(users()) || isCurrentOrParentUrl(roles()),
        });
    }

    return items;
}
