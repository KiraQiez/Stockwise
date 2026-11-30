import { AlertCircleIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function AlertError({
    errors,
    title,
}: {
    errors: string[];
    title?: string;
}) {
    return (
        <Alert className="border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
            <AlertCircleIcon />
            <AlertTitle>{title || 'Something went wrong.'}</AlertTitle>
            <AlertDescription className="text-inherit">
                {errors.length === 1 ? (
                    <p>{errors[0]}</p>
                ) : (
                    <ul className="list-inside list-disc">
                        {Array.from(new Set(errors)).map((error) => (
                            <li key={error}>{error}</li>
                        ))}
                    </ul>
                )}
            </AlertDescription>
        </Alert>
    );
}
