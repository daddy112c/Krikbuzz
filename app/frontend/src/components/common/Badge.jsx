import { cn } from '../../utils/cn';

const variants = {
    neutral: 'border-white/10 bg-white/[0.05] text-muted',
    live: 'border-primary/25 bg-primary/10 text-primary',
    lime: 'border-lime/25 bg-lime/10 text-lime',
    warning: 'border-warning/25 bg-warning/10 text-warning',
    danger: 'border-danger/25 bg-danger/10 text-danger',
};

export default function Badge({ children, variant = 'neutral', className }) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em]',
                variants[variant],
                className,
            )}
        >
            {children}
        </span>
    );
}