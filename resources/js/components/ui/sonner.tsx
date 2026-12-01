import { useFlashToast } from '@/hooks/use-flash-toast';
import { useAppearance } from '@/hooks/use-appearance';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

function Toaster({ ...props }: ToasterProps) {
    const { appearance } = useAppearance();

    useFlashToast();

    return (
        <Sonner
            theme={appearance}
            className="toaster group"
            position="bottom-right"
            richColors
            style={
                {
                    '--normal-bg': 'var(--popover)',
                    '--normal-text': 'var(--popover-foreground)',
                    '--normal-border': 'var(--border)',
                    '--success-bg': 'var(--success-surface)',
                    '--success-text': 'var(--success)',
                    '--success-border': 'var(--success)',
                    '--warning-bg': 'var(--warning-surface)',
                    '--warning-text': 'var(--warning)',
                    '--warning-border': 'var(--warning)',
                    '--error-bg': 'var(--danger-surface)',
                    '--error-text': 'var(--danger)',
                    '--error-border': 'var(--danger)',
                } as React.CSSProperties
            }
            {...props}
        />
    );
}

export { Toaster };
