import { Inbox } from 'lucide-react';

export default function EmptyState({ title, message, description, action }) {
    const body = message || description;

    return (
        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.025] p-8 text-center">
            <Inbox className="mx-auto h-8 w-8 text-muted" aria-hidden="true" />
            <h2 className="mt-3 font-display text-lg font-bold">{title}</h2>
            {body && (
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{body}</p>
            )}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}