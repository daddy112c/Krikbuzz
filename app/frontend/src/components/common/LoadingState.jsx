export default function LoadingState({ label = 'Loading content' }) {
    return (
        <div className="space-y-3" role="status" aria-label={label}>
            <span className="sr-only">{label}</span>
            <div className="h-5 w-1/3 animate-pulse rounded bg-white/[0.07]" />
            <div className="h-24 animate-pulse rounded-2xl bg-white/[0.045]" />
            <div className="h-24 animate-pulse rounded-2xl bg-white/[0.045]" />
        </div>
    );
}