import { usePage } from '@inertiajs/react';
import {
    Boxes,
    LayoutGrid,
    Package,
    ShieldCheck,
    Tags,
    Warehouse,
} from 'lucide-react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { dashboard } from '@/routes';
import { index as roles } from '@/routes/admin/roles';
import { index as users } from '@/routes/admin/users';
import { index as products } from '@/routes/catalog/products';
import { index as references } from '@/routes/catalog/references';
import {
    history,
    index as inventory,
    posting,
    reconciliation,
    reservations,
} from '@/routes/inventory';
import { index as transfers } from '@/routes/inventory/transfers';
import { index as warehouses } from '@/routes/warehouses';
import type { NavItem } from '@/types';

function useInventoryNavigation(): NavItem[] {
    const { component } = usePage();
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();

    return [
        {
            title: 'Balances',
            href: inventory(),
            isActive:
                component === 'inventory/capacities' ||
                [inventory(), posting(), reconciliation(), reservations()].some(
                    (route) => isCurrentUrl(route),
                ),
        },
        {
            title: 'Transfers',
            href: transfers(),
            isActive: isCurrentOrParentUrl(transfers()),
        },
        {
            title: 'Ledger',
            href: history(),
            isActive: isCurrentUrl(history()),
        },
    ];
}

export function useApplicationNavigation(
    variant: 'sidebar' | 'header' = 'sidebar',
): NavItem[] {
    const { can } = usePage().props.auth;
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const inventorySections = useInventoryNavigation();
    const items: NavItem[] = [
        { title: 'Dashboard', href: dashboard(), icon: LayoutGrid },
    ];
    const catalog: NavItem[] = [];

    if (can.viewProducts) {
        catalog.push({
            title: 'Products',
            href: products(),
            icon: Package,
            isActive: isCurrentOrParentUrl(products()),
        });
        catalog.push({
            title: 'Categories and units',
            href: references(),
            icon: Tags,
            isActive: isCurrentOrParentUrl(references()),
        });
    }

    if (can.viewWarehouses) {
        catalog.push({
            title: 'Warehouses',
            href: warehouses(),
            icon: Warehouse,
            isActive: isCurrentOrParentUrl(warehouses()),
        });
    }

    if (catalog.length > 0) {
        if (variant === 'sidebar') {
            items.push({
                title: 'Catalog',
                href: catalog[0].href,
                icon: Package,
                isActive: catalog.some((item) => item.isActive),
                children: catalog,
            });
        } else {
            items.push(
                ...catalog.map((item) =>
                    item.title === 'Products'
                        ? { ...item, title: 'Catalog' }
                        : item,
                ),
            );
        }
    }

    if (can.viewInventory) {
        items.push({
            title: 'Inventory',
            href: inventory(),
            icon: Boxes,
            isActive: inventorySections.some((item) => item.isActive),
            children: variant === 'sidebar' ? inventorySections : undefined,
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
