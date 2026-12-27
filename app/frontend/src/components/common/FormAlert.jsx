import { AlertCircle, CheckCircle2 } from 'lucide-react';

export default function FormAlert({ type = 'error', children }) {
    if (!children) {
        return null;
    }

    const success = type === 'success';

    return (
        <div
            className={`flex items-start gap-3 rounded-xl border p-4 text-sm leading-6 ${success
                    ? 'border-primary/20 bg-primary/[0.07] text-primary'
                    : 'border-danger/20 bg-danger/[0.07] text-danger'
                }`}
            role={success ? 'status' : 'alert'}
        >
            {success ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            ) : (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            )}
            <div>{children}</div>
        </div>
    );
}