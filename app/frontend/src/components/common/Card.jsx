import { cn } from '../../utils/cn';

export default function Card({ as: Element = 'div', className, children, ...props }) {
    return (
        <Element
            className={cn(
                'rounded-2xl border border-white/[0.08] bg-card/80 shadow-panel',
                className,
            )}
            {...props}
        >
            {children}
        </Element>
    );
}