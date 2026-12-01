import { Link } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
    wide = false,
}: AuthLayoutProps & { wide?: boolean }) {
    return (
        <div className="flex min-h-svh flex-col items-center justify-center bg-background px-4 py-6 sm:p-10">
            <div
                className={cn(
                    'w-full overflow-hidden rounded-2xl border bg-card shadow-sm',
                    wide ? 'max-w-5xl' : 'max-w-md p-5 sm:p-8',
                )}
            >
                {wide ? (
                    children
                ) : (
                    <div className="flex flex-col gap-8">
                        <div className="flex flex-col items-start gap-4">
                            <Link
                                href={home()}
                                className="inline-flex items-center gap-2 font-semibold"
                            >
                                <div className="mb-1 flex items-center justify-center">
                                    <AppLogoIcon className="size-11" />
                                </div>
                                <span className="text-lg tracking-tight">
                                    StockWise
                                </span>
                            </Link>

                            <div className="space-y-2">
                                <h1 className="page-title">{title}</h1>
                                <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                                    {description}
                                </p>
                            </div>
                        </div>
                        {children}
                    </div>
                )}
            </div>
        </div>
    );
}
