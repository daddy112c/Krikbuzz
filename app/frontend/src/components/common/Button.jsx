import { cn } from '../../utils/cn';

const VARIANTS = {
    primary: 'bg-gradient-to-r from-primary to-lime text-canvas hover:opacity-95 shadow-glow',
    secondary: 'border border-white/15 bg-white/[0.04] text-content hover:border-primary/40 hover:bg-primary/10',
    ghost: 'text-muted hover:bg-white/[0.06] hover:text-content',
    danger: 'border border-danger/40 bg-danger/15 text-danger hover:bg-danger/25',
};

const SIZES = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3.5 text-sm rounded-2xl',
};

export function buttonStyles({ variant = 'primary', size = 'md', className } = {}) {
    return cn(
        'inline-flex items-center justify-center gap-2 font-bold transition-all disabled:cursor-not-allowed disabled:opacity-55',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className,
    );
}

export default function Button({
    variant = 'primary',
    size = 'md',
    loading = false,
    className,
    children,
    disabled,
    type = 'button',
    ...props
}) {
    return (
        <button
            type={type}
            disabled={disabled || loading}
            className={buttonStyles({ variant, size, className })}
            {...props}
        >
            {loading ? (
                <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    <span>Please wait...</span>
                </>
            ) : (
                children
            )}
        </button>
    );
}
