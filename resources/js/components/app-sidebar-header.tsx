import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';

export function AppSidebarHeader() {
    return (
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border/50 px-4 transition-[height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 sm:px-6">
            <SidebarTrigger className="-ml-1 shrink-0" />
            <Button
                type="button"
                variant="outline"
                aria-label="Search"
                disabled
                className="h-8 w-full max-w-64 min-w-0 justify-start gap-2 bg-muted/50 text-muted-foreground shadow-none disabled:opacity-100"
            >
                <Search aria-hidden="true" />
                <span className="truncate font-normal">Search</span>
                <kbd className="ml-auto shrink-0 rounded-sm border bg-background px-1.5 text-xs leading-5 font-medium">
                    ⌘ K
                </kbd>
            </Button>
        </header>
    );
}
