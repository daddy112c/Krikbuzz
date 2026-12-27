import { Activity } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
    return (
        <footer className="border-t border-white/[0.07] bg-surface/40">
            <div className="page-shell flex flex-col gap-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
                <Link to="/" className="flex items-center gap-2 font-semibold text-content">
                    <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
                    Krikbuzz Live
                </Link>
                <p>Every Ball. Every Moment.</p>
                <p>Fictional demo competitions will always be labelled as simulated.</p>
            </div>
        </footer>
    );
}