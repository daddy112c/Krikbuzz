import { useCallback, useEffect, useState } from 'react';
import {
    Activity,
    CheckCircle,
    Pause,
    Play,
    RotateCcw,
    Shield,
    Trash2,
    Users,
    Zap,
} from 'lucide-react';
import { adminService } from '../services/adminService';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import Badge from '../components/common/Badge';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';

export default function AdminDashboardPage() {
    const { pushToast } = useToast();
    const [overview, setOverview] = useState(null);
    const [users, setUsers] = useState([]);
    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const loadAll = useCallback(async () => {
        try {
            const [dash, uList, mList] = await Promise.all([
                adminService.getDashboard(),
                adminService.getUsers(),
                adminService.getMatches(),
            ]);
            setOverview(dash);
            setUsers(uList);
            setMatches(mList);
            setError('');
        } catch (err) {
            setError(getApiErrorMessage(err, 'Admin access required or backend unavailable.'));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAll();
    }, [loadAll]);

    const runSimAction = async (matchId, payload, label) => {
        setBusy(true);
        try {
            await adminService.simulate(matchId, payload);
            pushToast({ title: 'Simulator updated', message: label, variant: 'success' });
            await loadAll();
        } catch (err) {
            pushToast({ title: 'Action failed', message: getApiErrorMessage(err), variant: 'danger' });
        } finally {
            setBusy(false);
        }
    };

    const handleModerate = async (messageId, action) => {
        try {
            await adminService.moderateChat(messageId, action);
            pushToast({ title: 'Moderation applied', message: `Message ${action}d.`, variant: 'info' });
            await loadAll();
        } catch (err) {
            pushToast({ title: 'Failed', message: getApiErrorMessage(err), variant: 'danger' });
        }
    };

    if (loading) {
        return (
            <main className="page-shell flex-1 py-12">
                <LoadingState label="Loading admin command centre..." />
            </main>
        );
    }

    if (error) {
        return (
            <main className="page-shell flex-1 py-12">
                <ErrorState message={error} onRetry={loadAll} />
            </main>
        );
    }

    const stats = overview?.stats || {};
    const sim = overview?.system?.simulator || {};

    return (
        <main className="page-shell flex-1 py-10 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="section-kicker flex items-center gap-1.5">
                        <Shield className="h-3.5 w-3.5" /> Server-Protected Control Plane
                    </p>
                    <h1 className="mt-1 font-display text-3xl font-extrabold text-content sm:text-4xl">
                        Admin Dashboard
                    </h1>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Badge variant={overview?.system?.mongodb === 'connected' ? 'live' : 'danger'}>
                        MongoDB: {overview?.system?.mongodb}
                    </Badge>
                    <Badge variant={overview?.system?.redis === 'connected' ? 'live' : 'warning'}>
                        Redis: {overview?.system?.redis}
                    </Badge>
                </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                    { label: 'Users', value: stats.totalUsers ?? 0, icon: Users },
                    { label: 'Live Matches', value: stats.liveMatches ?? 0, icon: Activity },
                    { label: 'Balls Stored', value: stats.totalBalls ?? 0, icon: Zap },
                    { label: 'Active Sockets', value: stats.activeSockets ?? 0, icon: Activity },
                ].map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                        <div key={kpi.label} className="rounded-2xl border border-white/[0.08] bg-card/80 p-5">
                            <p className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
                                {kpi.label}
                                <Icon className="h-4 w-4 text-primary" />
                            </p>
                            <p className="mt-2 stat-number font-display text-3xl font-extrabold text-content">
                                {kpi.value}
                            </p>
                        </div>
                    );
                })}
            </div>

            {/* Simulator Control */}
            <section className="rounded-2xl border border-lime/25 bg-card/85 p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="font-display text-lg font-extrabold text-content">
                            Demo Match Simulator ({sim.matchId || 'demo'})
                        </h2>
                        <p className="text-xs text-muted">
                            Interval: {sim.intervalMs}ms · Ticks: {sim.ticks} · Status:{' '}
                            <strong className={sim.paused ? 'text-warning' : 'text-primary'}>
                                {sim.paused ? 'Paused' : sim.active ? 'Running' : 'Stopped'}
                            </strong>
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            disabled={busy}
                            onClick={() => runSimAction('demo', { action: 'step' }, 'Bowled 1 random delivery.')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-extrabold text-canvas disabled:opacity-50"
                        >
                            <Zap className="h-3.5 w-3.5" /> Bowl Ball
                        </button>
                        <button
                            disabled={busy}
                            onClick={() => runSimAction('demo', { action: 'step', batterRuns: 6 }, 'Simulated SIX!')}
                            className="rounded-xl border border-lime/40 bg-lime/15 px-3 py-2 text-xs font-bold text-lime disabled:opacity-50"
                        >
                            +6
                        </button>
                        <button
                            disabled={busy}
                            onClick={() => runSimAction('demo', { action: 'step', batterRuns: 4 }, 'Simulated FOUR!')}
                            className="rounded-xl border border-primary/40 bg-primary/15 px-3 py-2 text-xs font-bold text-primary disabled:opacity-50"
                        >
                            +4
                        </button>
                        <button
                            disabled={busy}
                            onClick={() => runSimAction('demo', { action: 'step', isWicket: true, wicketType: 'bowled' }, 'Simulated WICKET!')}
                            className="rounded-xl border border-danger/40 bg-danger/15 px-3 py-2 text-xs font-bold text-danger disabled:opacity-50"
                        >
                            Wicket
                        </button>
                        <button
                            disabled={busy}
                            onClick={() =>
                                runSimAction(
                                    'demo',
                                    { action: sim.paused ? 'resume' : 'pause' },
                                    sim.paused ? 'Simulator resumed.' : 'Simulator paused.',
                                )
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-bold text-content"
                        >
                            {sim.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                            {sim.paused ? 'Resume' : 'Pause'}
                        </button>
                        <button
                            disabled={busy}
                            onClick={() => runSimAction('demo', { action: 'reset' }, 'Demo cycle reset (seq preserved).')}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-warning/35 bg-warning/10 px-3.5 py-2 text-xs font-bold text-warning"
                        >
                            <RotateCcw className="h-3.5 w-3.5" /> Reset Cycle
                        </button>
                    </div>
                </div>
            </section>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Moderation Queue */}
                <section className="rounded-2xl border border-white/[0.08] bg-card/75 p-5">
                    <h2 className="font-display text-base font-extrabold text-content">Chat Moderation Queue</h2>
                    <div className="mt-4 space-y-2.5">
                        {overview?.flaggedChat?.length ? (
                            overview.flaggedChat.map((msg) => (
                                <div key={msg._id} className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.07] bg-surface/70 p-3">
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-content">{msg.username}</p>
                                        <p className="text-sm text-muted break-words">{msg.text}</p>
                                    </div>
                                    <div className="flex shrink-0 gap-1">
                                        <button
                                            onClick={() => handleModerate(msg._id, 'approve')}
                                            className="rounded-lg bg-primary/15 p-1.5 text-primary hover:bg-primary/25"
                                            title="Approve"
                                        >
                                            <CheckCircle className="h-4 w-4" />
                                        </button>
                                        <button
                                            onClick={() => handleModerate(msg._id, 'remove')}
                                            className="rounded-lg bg-danger/15 p-1.5 text-danger hover:bg-danger/25"
                                            title="Remove"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p className="text-sm text-muted">No flagged messages waiting for review.</p>
                        )}
                    </div>
                </section>

                {/* Recent Audit Logs */}
                <section className="rounded-2xl border border-white/[0.08] bg-card/75 p-5">
                    <h2 className="font-display text-base font-extrabold text-content">Recent Admin Audit Logs</h2>
                    <div className="mt-4 space-y-2">
                        {overview?.recentLogs?.length ? (
                            overview.recentLogs.map((log) => (
                                <div key={log._id} className="flex items-center justify-between rounded-xl border border-white/[0.05] bg-surface/60 px-3.5 py-2.5 text-xs">
                                    <div>
                                        <span className="font-mono text-primary">{log.action}</span>
                                        <span className="ml-2 text-muted">{log.targetId}</span>
                                    </div>
                                    <span className="text-muted">
                                        {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                            ))
                        ) : (
                            <p className="text-sm text-muted">No admin actions recorded yet.</p>
                        )}
                    </div>
                </section>
            </div>

            {/* Matches & Users summary */}
            <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-white/[0.08] bg-card/75 p-5">
                    <h2 className="font-display text-base font-extrabold text-content">Matches ({matches.length})</h2>
                    <div className="mt-3 space-y-2 max-h-72 overflow-y-auto">
                        {matches.map((m) => (
                            <div key={m.matchId} className="flex items-center justify-between rounded-xl border border-white/[0.05] bg-surface/60 px-3.5 py-2.5 text-xs">
                                <span className="font-semibold text-content">
                                    {m.teamA?.shortName} vs {m.teamB?.shortName}{' '}
                                    <span className="font-mono text-muted">({m.matchId})</span>
                                </span>
                                <Badge variant={m.status === 'live' ? 'live' : 'neutral'}>{m.status}</Badge>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="rounded-2xl border border-white/[0.08] bg-card/75 p-5">
                    <h2 className="font-display text-base font-extrabold text-content">Users ({users.length})</h2>
                    <div className="mt-3 space-y-2 max-h-72 overflow-y-auto">
                        {users.map((u) => (
                            <div key={u._id} className="flex items-center justify-between rounded-xl border border-white/[0.05] bg-surface/60 px-3.5 py-2.5 text-xs">
                                <div>
                                    <p className="font-semibold text-content">{u.username || u.name}</p>
                                    <p className="text-muted">{u.email}</p>
                                </div>
                                <Badge variant={u.role === 'admin' ? 'lime' : 'neutral'}>{u.role}</Badge>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </main>
    );
}
