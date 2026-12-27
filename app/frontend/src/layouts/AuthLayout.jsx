import { motion, useReducedMotion } from 'framer-motion';
import { Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '../components/common/Card';

export default function AuthLayout({
    eyebrow,
    title,
    description,
    children,
    footer,
}) {
    const reduceMotion = useReducedMotion();

    return (
        <main className="page-shell relative flex min-h-[calc(100vh-145px)] items-center justify-center py-10">
            <div className="pointer-events-none absolute left-1/2 top-1/3 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/[0.08] blur-[100px]" />

            <motion.div
                className="w-full max-w-md"
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
            >
                <Link to="/" className="mb-7 flex items-center justify-center gap-2 md:hidden">
                    <Activity className="h-5 w-5 text-primary" aria-hidden="true" />
                    <span className="font-display text-lg font-bold">Krikbuzz Live</span>
                </Link>

                <Card className="glass-panel p-6 sm:p-8">
                    <p className="section-kicker">{eyebrow}</p>
                    <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight">
                        {title}
                    </h1>
                    <p className="mt-3 text-sm leading-6 text-muted">{description}</p>
                    <div className="mt-7">{children}</div>
                </Card>

                {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
            </motion.div>
        </main>
    );
}