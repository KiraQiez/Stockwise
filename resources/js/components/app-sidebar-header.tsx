import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';

export function AppSidebarHeader() {
    const { triggerRef } = useSidebar();

    return (
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border bg-sidebar px-4 text-sidebar-foreground sm:px-6 lg:px-8">
            <SidebarTrigger
                ref={triggerRef}
                className="-ml-1 shrink-0 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-sidebar-ring"
            />
            <Button
                type="button"
                variant="outline"
                aria-label="Search"
                disabled
                className="h-9 w-full max-w-64 min-w-0 justify-start gap-2 rounded-lg border-sidebar-border bg-sidebar-accent text-sidebar-foreground shadow-none disabled:opacity-100"
            >
                <Search aria-hidden="true" />
                <span className="truncate font-normal">Search</span>
                <kbd className="ml-auto shrink-0 rounded border border-sidebar-border bg-sidebar px-1.5 text-xs leading-5 font-medium">
                    ⌘ K
                </kbd>
            </Button>
        </header>
    );
}
