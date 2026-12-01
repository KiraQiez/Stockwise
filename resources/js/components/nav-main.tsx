import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    useSidebar,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { NavItem } from '@/types';

function NavIcon({ icon: Icon }: Pick<NavItem, 'icon'>) {
    return (
        Icon && (
            <Icon
                aria-hidden="true"
                className="in-[[data-active=true]]:fill-current in-[[data-active=true]]:[&.lucide-shield-check>path:last-child]:stroke-sidebar-primary"
            />
        )
    );
}

function NavDropdown({ item, links }: { item: NavItem; links: NavItem[] }) {
    const { currentUrl, isCurrentUrl } = useCurrentUrl();
    const { isMobile, state, setOpen, setOpenMobile } = useSidebar();
    const [selection, setSelection] = useState<{
        path: string;
        open: boolean;
    }>();
    const iconOnly = !isMobile && state === 'collapsed';
    const open =
        !iconOnly &&
        (selection?.path === currentUrl
            ? selection.open
            : Boolean(item.isActive));

    return (
        <Collapsible
            asChild
            open={open}
            onOpenChange={(show) => {
                if (show && iconOnly) {
                    setOpen(true);
                }
                setSelection({ path: currentUrl, open: show });
            }}
        >
            <SidebarMenuItem>
                <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                        type="button"
                        isActive={item.isActive}
                        tooltip={{ children: item.title }}
                    >
                        <NavIcon icon={item.icon} />
                        <span className="flex-1 truncate text-left">
                            {item.title}
                        </span>
                        <ChevronRight
                            aria-hidden="true"
                            className="ml-auto group-data-[collapsible=icon]:hidden in-[[data-state=open]]:rotate-90 motion-safe:transition-transform"
                        />
                    </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent>
                    <SidebarMenuSub>
                        {links.map((link) => {
                            const active =
                                link.isActive ?? isCurrentUrl(link.href);
                            return (
                                <SidebarMenuSubItem key={link.title}>
                                    <SidebarMenuSubButton
                                        asChild
                                        isActive={active}
                                        className="data-[active=true]:font-medium"
                                    >
                                        <Link
                                            href={link.href}
                                            aria-current={
                                                active ? 'page' : undefined
                                            }
                                            onClick={() => setOpenMobile(false)}
                                        >
                                            <span>{link.title}</span>
                                        </Link>
                                    </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                            );
                        })}
                    </SidebarMenuSub>
                </CollapsibleContent>
            </SidebarMenuItem>
        </Collapsible>
    );
}

export function NavMain({ items }: { items: NavItem[] }) {
    const { isCurrentUrl } = useCurrentUrl();
    const { setOpenMobile } = useSidebar();

    return (
        <SidebarGroup className="px-2 py-0">
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarMenu>
                {items.map((item) =>
                    item.children?.length ? (
                        <NavDropdown
                            key={item.title}
                            item={item}
                            links={item.children}
                        />
                    ) : (
                        <SidebarMenuItem key={item.title}>
                            <SidebarMenuButton
                                asChild
                                isActive={
                                    item.isActive ?? isCurrentUrl(item.href)
                                }
                                tooltip={{ children: item.title }}
                            >
                                <Link
                                    href={item.href}
                                    aria-current={
                                        (item.isActive ??
                                        isCurrentUrl(item.href))
                                            ? 'page'
                                            : undefined
                                    }
                                    prefetch
                                    onClick={() => setOpenMobile(false)}
                                >
                                    <NavIcon icon={item.icon} />
                                    <span>{item.title}</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    ),
                )}
            </SidebarMenu>
        </SidebarGroup>
    );
}
