import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function FormField({
    label,
    error,
    hint,
    className,
    type = 'text',
    ...inputProps
}) {
    const generatedId = useId();
    const [showPassword, setShowPassword] = useState(false);
    const id = inputProps.id || generatedId;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const isPassword = type === 'password';
    const resolvedType = isPassword && showPassword ? 'text' : type;

    return (
        <div className={className}>
            <label htmlFor={id} className="mb-2 block text-sm font-medium text-content">
                {label}
            </label>
            <div className="relative">
                <input
                    {...inputProps}
                    id={id}
                    type={resolvedType}
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                        error ? errorId : hint ? hintId : undefined
                    }
                    className={cn(
                        'min-h-12 w-full rounded-xl border bg-canvas/60 px-4 py-3 text-sm text-content outline-none transition-colors placeholder:text-muted/60',
                        isPassword && 'pr-12',
                        error
                            ? 'border-danger/60 focus:border-danger'
                            : 'border-white/10 focus:border-primary/60',
                    )}
                />
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-white/[0.06] hover:text-content"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        tabIndex={-1}
                    >
                        {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                    </button>
                )}
            </div>
            {error ? (
                <p id={errorId} className="mt-2 text-xs leading-5 text-danger" role="alert">
                    {error}
                </p>
            ) : hint ? (
                <p id={hintId} className="mt-2 text-xs leading-5 text-muted">
                    {hint}
                </p>
            ) : null}
        </div>
    );
}