import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    Activity,
    Bot,
    LogOut,
    Menu,
    MessageSquare,
    Shield,
    Sparkles,
    Target,
    Trophy,
    User,
    X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/cn';
import Badge from '../common/Badge';

const NAV_LINKS = [
    { to: '/matches', label: 'Matches', icon: Activity },
    { to: '/predictions', label: 'Predict', icon: Target },
    { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    { to: '/chat', label: 'Fan Chat', icon: MessageSquare },
    { to: '/ask-the-match', label: 'Ask AI', icon: Bot },
];

export default function Navbar() {
    const [open, setOpen] = useState(false);
    const { user, isAuthenticated, isAdmin, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        setOpen(false);
        navigate('/');
    };

    return (
        <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-canvas/85 backdrop-blur-xl">
            <nav
                className="page-shell flex h-[72px] items-center justify-between gap-4"
                aria-label="Main navigation"
            >
                <div className="flex items-center gap-3">
                    <Link
                        to="/"
                        className="flex items-center gap-2.5"
                        onClick={() => setOpen(false)}
                    >
                        <span className="grid h-10 w-10 place-items-center rounded-xl border border-primary/30 bg-primary/15 text-primary shadow-glow">
                            <Activity className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span>
                            <span className="block font-display text-lg font-extrabold leading-none tracking-tight">
                                Krik<span className="text-primary">buzz</span>
                            </span>
                            <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.28em] text-lime">
                                Live
                            </span>
                        </span>
                    </Link>
                    <Badge variant="warning" className="hidden text-[9px] xl:inline-flex">
                        <Sparkles className="h-2.5 w-2.5" />
                        Demo Mode
                    </Badge>
                </div>

                {/* Desktop links */}
                <div className="hidden items-center gap-1 lg:flex">
                    {NAV_LINKS.map((link) => {
                        const Icon = link.icon;
                        return (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                className={({ isActive }) =>
                                    cn(
                                        'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-colors',
                                        isActive
                                            ? 'bg-primary/15 text-primary border border-primary/30'
                                            : 'text-muted border border-transparent hover:bg-white/[0.04] hover:text-content',
                                    )
                                }
                            >
                                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                {link.label}
                            </NavLink>
                        );
                    })}
                    {isAdmin && (
                        <NavLink
                            to="/admin"
                            className={({ isActive }) =>
                                cn(
                                    'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-colors',
                                    isActive
                                        ? 'bg-lime/15 text-lime border border-lime/30'
                                        : 'text-lime/80 border border-transparent hover:bg-lime/10 hover:text-lime',
                                )
                            }
                        >
                            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                            Admin
                        </NavLink>
                    )}
                </div>

                {/* Auth actions */}
                <div className="hidden items-center gap-2 lg:flex">
                    {isAuthenticated ? (
                        <>
                            <Link
                                to="/profile"
                                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold text-content transition-colors hover:border-primary/40"
                            >
                                <span className="grid h-6 w-6 place-items-center rounded-full bg-primary/20 text-[10px] font-extrabold text-primary">
                                    {user?.avatar || user?.name?.slice(0, 2).toUpperCase()}
                                </span>
                                <span className="max-w-[100px] truncate">{user?.username || user?.name}</span>
                            </Link>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-muted transition-colors hover:border-danger/40 hover:text-danger"
                                aria-label="Log out"
                                title="Log out"
                            >
                                <LogOut className="h-4 w-4" />
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                to="/login"
                                className="rounded-xl px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-muted transition-colors hover:text-content"
                            >
                                Log in
                            </Link>
                            <Link
                                to="/register"
                                className="rounded-xl bg-gradient-to-r from-primary to-lime px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-canvas transition-opacity hover:opacity-90"
                            >
                                Sign up
                            </Link>
                        </>
                    )}
                </div>

                {/* Mobile toggle */}
                <button
                    type="button"
                    className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-content lg:hidden"
                    aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
                    aria-expanded={open}
                    onClick={() => setOpen((v) => !v)}
                >
                    {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
            </nav>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden border-t border-white/[0.07] bg-surface/95 lg:hidden"
                    >
                        <div className="page-shell flex flex-col gap-1 py-4">
                            {NAV_LINKS.map((link) => {
                                const Icon = link.icon;
                                return (
                                    <NavLink
                                        key={link.to}
                                        to={link.to}
                                        onClick={() => setOpen(false)}
                                        className={({ isActive }) =>
                                            cn(
                                                'flex items-center gap-2.5 rounded-xl px-3.5 py-3 text-sm font-semibold',
                                                isActive
                                                    ? 'bg-primary/15 text-primary'
                                                    : 'text-muted hover:bg-white/[0.04] hover:text-content',
                                            )
                                        }
                                    >
                                        <Icon className="h-4 w-4" />
                                        {link.label}
                                    </NavLink>
                                );
                            })}
                            {isAdmin && (
                                <NavLink
                                    to="/admin"
                                    onClick={() => setOpen(false)}
                                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-3 text-sm font-semibold text-lime hover:bg-lime/10"
                                >
                                    <Shield className="h-4 w-4" />
                                    Admin Dashboard
                                </NavLink>
                            )}
                            <div className="mt-2 border-t border-white/[0.07] pt-3 flex flex-col gap-2">
                                {isAuthenticated ? (
                                    <>
                                        <Link
                                            to="/profile"
                                            onClick={() => setOpen(false)}
                                            className="flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2.5 text-sm font-semibold text-content"
                                        >
                                            <User className="h-4 w-4 text-primary" />
                                            Profile ({user?.username || user?.name})
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm font-semibold text-danger"
                                        >
                                            <LogOut className="h-4 w-4" />
                                            Log out
                                        </button>
                                    </>
                                ) : (
                                    <div className="grid grid-cols-2 gap-2">
                                        <Link
                                            to="/login"
                                            onClick={() => setOpen(false)}
                                            className="rounded-xl border border-white/15 py-2.5 text-center text-sm font-bold text-content"
                                        >
                                            Log in
                                        </Link>
                                        <Link
                                            to="/register"
                                            onClick={() => setOpen(false)}
                                            className="rounded-xl bg-gradient-to-r from-primary to-lime py-2.5 text-center text-sm font-extrabold text-canvas"
                                        >
                                            Sign up
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    );
}
