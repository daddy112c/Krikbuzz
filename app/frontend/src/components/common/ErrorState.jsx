import { AlertTriangle, RefreshCw } from 'lucide-react';
import Button from './Button';

export default function ErrorState({
    title = 'Unable to load this content',
    message = 'Please try again.',
    onRetry,
}) {
    return (
        <div
            className="rounded-2xl border border-danger/20 bg-danger/[0.06] p-6 text-center"
            role="alert"
        >
            <AlertTriangle className="mx-auto h-7 w-7 text-danger" aria-hidden="true" />
            <h2 className="mt-3 font-display text-lg font-bold">{title}</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted">{message}</p>
            {onRetry && (
                <Button className="mt-5" variant="secondary" onClick={onRetry}>
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Retry
                </Button>
            )}
        </div>
    );
}