import { cn } from '../../utils/cn';

const SIZES = {
    sm: 'h-8 w-8 text-[11px] rounded-lg',
    md: 'h-11 w-11 text-xs rounded-xl',
    lg: 'h-14 w-14 text-sm rounded-2xl',
    xl: 'h-16 w-16 text-base rounded-2xl',
};

export default function TeamBadge({ team, size = 'md', className }) {
    const color = team?.primaryColor || '#16C784';
    const label = team?.badge || team?.shortName?.slice(0, 2) || 'KB';

    return (
        <span
            className={cn(
                'grid shrink-0 place-items-center border font-display font-extrabold tracking-tight text-white shadow-inner',
                SIZES[size] || SIZES.md,
                className,
            )}
            style={{
                background: `linear-gradient(145deg, ${color}33, ${color}14)`,
                borderColor: `${color}55`,
                boxShadow: `0 0 24px ${color}18`,
            }}
            aria-label={team?.name || label}
        >
            {label}
        </span>
    );
}
