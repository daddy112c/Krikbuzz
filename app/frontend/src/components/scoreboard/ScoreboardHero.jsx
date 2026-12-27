import { AnimatePresence, motion } from 'framer-motion';
import { Bell, BellOff, MapPin, Radio, RefreshCw, WifiOff } from 'lucide-react';
import Badge from '../common/Badge';
import TeamBadge from '../common/TeamBadge';
import OverStrip from './OverStrip';

export default function ScoreboardHero({
    scoreboard,
    connectionState = 'live',
    lastSeq = 0,
    notificationsEnabled = false,
    onToggleNotifications,
    offline = false,
}) {
    if (!scoreboard) return null;

    const current = scoreboard.current;
    const isLive = scoreboard.status === 'live';
    const inn1 = scoreboard.innings?.find((i) => i.inningsNumber === 1);
    const inn2 = scoreboard.innings?.find((i) => i.inningsNumber === 2);

    const statusBadge = offline ? (
        <Badge variant="danger">
            <WifiOff className="h-3 w-3" />
            Offline Snapshot
        </Badge>
    ) : connectionState === 'live' ? (
        <Badge variant="live">
            <span className="h-2 w-2 rounded-full bg-primary animate-live-pulse" />
            Live · #{lastSeq}
        </Badge>
    ) : (
        <Badge variant="warning">
            <RefreshCw className="h-3 w-3 animate-spin" />
            {connectionState === 'syncing' ? 'Replaying missed balls' : 'Reconnecting'}
        </Badge>
    );

    return (
        <section
            aria-label="Live match scoreboard"
            className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#122236] via-surface to-canvas p-5 shadow-panel sm:p-7"
        >
            <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-lime/10 blur-3xl" />

            {/* Top bar */}
            <div className="relative flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-muted">
                        {scoreboard.tournament}
                    </span>
                    {scoreboard.isDemoMatch && (
                        <Badge variant="warning">Simulated Match</Badge>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    {statusBadge}
                    {onToggleNotifications && (
                        <button
                            type="button"
                            onClick={onToggleNotifications}
                            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 text-[11px] font-bold uppercase tracking-wider text-muted transition-colors hover:border-primary/40 hover:text-content"
                            aria-label={notificationsEnabled ? 'Disable wicket alerts' : 'Enable wicket alerts'}
                        >
                            {notificationsEnabled ? (
                                <>
                                    <Bell className="h-3.5 w-3.5 text-primary" /> Alerts On
                                </>
                            ) : (
                                <>
                                    <BellOff className="h-3.5 w-3.5" /> Alerts
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>

            {/* Teams + Animated Score */}
            <div className="relative mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
                <div>
                    <div className="flex items-center gap-4">
                        <TeamBadge team={current?.battingTeam || scoreboard.teamA} size="xl" />
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                                {isLive ? `Innings ${current?.inningsNumber || 1} · Batting` : scoreboard.status}
                            </p>
                            <h1 className="mt-0.5 font-display text-xl font-extrabold tracking-tight text-content sm:text-2xl">
                                {current?.battingTeam?.name || scoreboard.teamA?.name}{' '}
                                <span className="text-muted">vs {current?.bowlingTeam?.shortName || scoreboard.teamB?.shortName}</span>
                            </h1>
                        </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-baseline gap-4 stat-number">
                        <AnimatePresence mode="popLayout">
                            <motion.div
                                key={`${current?.totalRuns}-${current?.wickets}`}
                                initial={{ scale: 1.08, y: -6, opacity: 0.7 }}
                                animate={{ scale: 1, y: 0, opacity: 1 }}
                                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                                className="font-display text-5xl font-extrabold leading-none tracking-tight text-content sm:text-6xl"
                            >
                                {current ? `${current.totalRuns}/${current.wickets}` : '0/0'}
                            </motion.div>
                        </AnimatePresence>
                        <div>
                            <span className="font-display text-xl font-bold text-lime">
                                {current?.overs || '0.0'}
                            </span>
                            <span className="ml-1.5 text-sm text-muted">/ {scoreboard.maxOvers} ov</span>
                        </div>
                    </div>

                    {scoreboard.result ? (
                        <p className="mt-3 text-sm font-bold text-lime">{scoreboard.result}</p>
                    ) : inn2?.target ? (
                        <p className="mt-3 text-sm font-medium text-content/90">
                            Target <strong className="text-lime">{inn2.target}</strong> · Need{' '}
                            <strong className="text-primary">{Math.max(0, inn2.target - inn2.totalRuns)}</strong> from{' '}
                            <strong>{Math.max(0, scoreboard.maxOvers * 6 - inn2.legalBalls)}</strong> balls
                        </p>
                    ) : inn1 && current?.inningsNumber === 1 ? (
                        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                            <MapPin className="h-3.5 w-3.5" /> {scoreboard.venue}
                        </p>
                    ) : null}
                </div>

                {/* Live metrics strip */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
                    <MetricTile label="Current RR" value={current?.runRate?.toFixed?.(2) ?? '0.00'} accent="primary" />
                    <MetricTile
                        label={current?.requiredRunRate !== null && current?.requiredRunRate !== undefined ? 'Required RR' : 'Extras'}
                        value={
                            current?.requiredRunRate !== null && current?.requiredRunRate !== undefined
                                ? current.requiredRunRate.toFixed(2)
                                : String(current?.extras?.total ?? 0)
                        }
                        accent="lime"
                    />
                    {scoreboard.currentBatters?.map((batter) => (
                        <div
                            key={batter.playerId}
                            className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5"
                        >
                            <p className="truncate text-xs font-semibold text-content">
                                {batter.name} {batter.isStriker && <span className="text-lime">*</span>}
                            </p>
                            <p className="mt-1 stat-number text-sm font-bold text-primary">
                                {batter.runs} <span className="text-xs font-normal text-muted">({batter.balls})</span>
                            </p>
                        </div>
                    ))}
                    {scoreboard.currentBowler && (
                        <div className="col-span-2 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-muted flex items-center gap-1">
                                    <Radio className="h-3 w-3 text-warning" /> Bowling
                                </p>
                                <p className="truncate text-xs font-semibold text-content">
                                    {scoreboard.currentBowler.name}
                                </p>
                            </div>
                            <p className="stat-number text-sm font-bold text-content">
                                {scoreboard.currentBowler.wickets}/{scoreboard.currentBowler.runsConceded}{' '}
                                <span className="text-xs font-normal text-muted">({scoreboard.currentBowler.overs})</span>
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* This Over Strip */}
            <div className="relative mt-6 border-t border-white/[0.08] pt-4">
                <OverStrip balls={scoreboard.thisOver || []} />
            </div>
        </section>
    );
}

function MetricTile({ label, value, accent }) {
    return (
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">{label}</p>
            <p
                className={`mt-1 stat-number font-display text-2xl font-extrabold ${
                    accent === 'lime' ? 'text-lime' : 'text-primary'
                }`}
            >
                {value}
            </p>
        </div>
    );
}
