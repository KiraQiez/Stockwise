import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';

export function AppSidebarHeader() {
    return (
        <header className="sticky top-3 z-20 mx-4 mt-3 flex h-14 shrink-0 items-center gap-3 rounded-full border bg-card/95 px-2 shadow-xs backdrop-blur sm:mx-6 lg:mx-8">
            <SidebarTrigger className="size-9 shrink-0 rounded-full hover:bg-accent" />
            <Button
                type="button"
                variant="outline"
                aria-label="Search"
                disabled
                className="h-9 w-full max-w-64 min-w-0 justify-start gap-2 border-border bg-background text-muted-foreground shadow-none disabled:opacity-100"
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
