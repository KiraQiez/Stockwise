import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import type { NavItem } from '@/types';

export function SectionSelector({
    label,
    section,
    sections,
}: {
    label: string;
    section: string;
    sections: { label: string; href: NavItem['href'] }[];
}) {
    return (
        <nav
            aria-label={label}
            className="rounded-md border border-input bg-secondary p-0.5"
        >
            <div className="relative grid auto-cols-fr grid-flow-col">
                <span
                    aria-hidden="true"
                    className={cn(
                        'pointer-events-none absolute inset-y-0 left-0 rounded-sm bg-primary motion-safe:transition-[translate] motion-safe:duration-200',
                        sections.length === 2 ? 'w-1/2' : 'w-full',
                        sections.length === 2 &&
                            section === sections[1]?.label &&
                            'translate-x-full',
                    )}
                />
                {sections.map(({ label, href }) => (
                    <Link
                        key={label}
                        href={href}
                        preserveState
                        aria-current={section === label ? 'page' : undefined}
                        className={cn(
                            'relative inline-flex h-7 min-w-16 items-center justify-center rounded-sm px-2.5 text-sm font-medium focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-safe:transition-colors',
                            section === label
                                ? 'text-primary-foreground'
                                : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        {label}
                    </Link>
                ))}
            </div>
        </nav>
    );
}
