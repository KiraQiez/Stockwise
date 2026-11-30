import { usePage } from '@inertiajs/react';
import {
    Boxes,
    LayoutGrid,
    Package,
    ShieldCheck,
    Warehouse,
} from 'lucide-react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { dashboard } from '@/routes';
import { index as products } from '@/routes/catalog/products';
import { index as references } from '@/routes/catalog/references';
import { index as roles } from '@/routes/admin/roles';
import { index as users } from '@/routes/admin/users';
import { index as inventory } from '@/routes/inventory';
import { index as warehouses } from '@/routes/warehouses';
import type { NavItem } from '@/types';

export function useApplicationNavigation(): NavItem[] {
    const { can } = usePage().props.auth;
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const items: NavItem[] = [
        { title: 'Dashboard', href: dashboard(), icon: LayoutGrid },
    ];

    if (can.viewProducts) {
        items.push({
            title: 'Catalog',
            href: products(),
            icon: Package,
            isActive:
                isCurrentOrParentUrl(products()) ||
                isCurrentOrParentUrl(references()),
        });
    }

    if (can.viewWarehouses) {
        items.push({
            title: 'Warehouses',
            href: warehouses(),
            icon: Warehouse,
            isActive: isCurrentOrParentUrl(warehouses()),
        });
    }

    if (can.viewInventory) {
        items.push({
            title: 'Inventory',
            href: inventory(),
            icon: Boxes,
            isActive: isCurrentOrParentUrl(inventory()),
        });
    }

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
