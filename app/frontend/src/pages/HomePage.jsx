import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
    Activity,
    ArrowRight,
    Bot,
    MessageSquare,
    Radio,
    ShieldCheck,
    Sparkles,
    Target,
    Trophy,
    Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { heroItemVariants, heroVariants } from '../animations/variants';
import Badge from '../components/common/Badge';
import TeamBadge from '../components/common/TeamBadge';
import MatchCard from '../components/matches/MatchCard';
import Podium from '../components/leaderboard/Podium';
import LoadingState from '../components/common/LoadingState';
import { matchService } from '../services/matchService';
import { leaderboardService } from '../services/leaderboardService';
import { DEMO_TOURNAMENTS } from '../data/demoData';

export default function HomePage() {
    const [matches, setMatches] = useState([]);
    const [leaders, setLeaders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        async function load() {
            try {
                const [matchList, leaderList] = await Promise.all([
                    matchService.list(),
                    leaderboardService.getGlobal('global', 5),
                ]);
                if (!active) return;
                setMatches(matchList);
                setLeaders(leaderList);
            } catch {
                if (active) setError('Unable to reach the live match server. Make sure the backend and MongoDB are running.');
            } finally {
                if (active) setLoading(false);
            }
        }
        load();
        const interval = setInterval(load, 10000);
        return () => {
            active = false;
            clearInterval(interval);
        };
    }, []);

    const liveMatches = matches.filter((m) => m.status === 'live');
    const upcomingMatches = matches.filter((m) => m.status === 'scheduled');
    const completedMatches = matches.filter((m) => m.status === 'completed');
    const featured = liveMatches[0] || matches[0] || null;
    const featuredInn = featured?.currentScore;

    return (
        <main className="flex-1">
            {/* Cinematic Stadium Hero */}
            <section className="relative overflow-hidden border-b border-white/[0.06] py-16 sm:py-24">
                <div className="stadium-grid pointer-events-none absolute inset-0" />
                <div className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-primary/15 blur-[110px]" />
                <div className="pointer-events-none absolute right-[10%] top-20 h-60 w-60 rounded-full bg-lime/10 blur-[90px]" />

                <div className="page-shell relative grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
                    <motion.div variants={heroVariants} initial="hidden" animate="visible">
                        <motion.div variants={heroItemVariants} className="flex flex-wrap items-center gap-2">
                            <Badge variant="live">
                                <span className="h-2 w-2 rounded-full bg-primary animate-live-pulse" />
                                Always-Live Broadcast Centre
                            </Badge>
                            <Badge variant="warning">Demo Mode · Simulated Feed</Badge>
                        </motion.div>

                        <motion.h1
                            variants={heroItemVariants}
                            className="mt-6 font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-content sm:text-6xl"
                        >
                            Every Ball.{' '}
                            <span className="bg-gradient-to-r from-primary via-lime to-primary bg-clip-text text-transparent">
                                Every Moment.
                            </span>
                        </motion.h1>

                        <motion.p
                            variants={heroItemVariants}
                            className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg"
                        >
                            Real-time scores synced under a second, lossless reconnect replay, next-over fan predictions, AI-moderated stadium chat, and zero-hallucination match Q&amp;A.
                        </motion.p>

                        <motion.div variants={heroItemVariants} className="mt-8 flex flex-wrap gap-3">
                            <Link
                                to={featured ? `/matches/${featured.matchId}` : '/matches'}
                                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-primary to-lime px-6 py-3.5 text-sm font-extrabold text-canvas shadow-glow transition-transform hover:scale-[1.02]"
                            >
                                <Radio className="h-4 w-4" />
                                Open Live Match Centre
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                            <Link
                                to="/matches"
                                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-bold text-content transition-colors hover:border-primary/40 hover:bg-primary/10"
                            >
                                Explore Matches
                            </Link>
                        </motion.div>

                        <motion.div
                            variants={heroItemVariants}
                            className="mt-10 grid grid-cols-3 gap-4 border-t border-white/[0.08] pt-6 max-w-lg"
                        >
                            <div>
                                <p className="font-display text-2xl font-extrabold text-primary stat-number">&lt;1s</p>
                                <p className="text-[11px] uppercase tracking-wider text-muted">Socket Fan-out</p>
                            </div>
                            <div>
                                <p className="font-display text-2xl font-extrabold text-lime stat-number">100%</p>
                                <p className="text-[11px] uppercase tracking-wider text-muted">Seq Replay Safe</p>
                            </div>
                            <div>
                                <p className="font-display text-2xl font-extrabold text-content stat-number">AI</p>
                                <p className="text-[11px] uppercase tracking-wider text-muted">Grounded Stats</p>
                            </div>
                        </motion.div>
                    </motion.div>

                    {/* Featured Live Match Spotlight Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 24, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                    >
                        {loading ? (
                            <LoadingState label="Tuning into live broadcast..." />
                        ) : featured ? (
                            <div className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-7">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
                                        {featured.tournament}
                                    </span>
                                    <Badge variant={featured.status === 'live' ? 'live' : 'lime'}>
                                        <span className="h-1.5 w-1.5 rounded-full bg-current animate-live-pulse" />
                                        {featured.status === 'live' ? 'Simulated Live' : featured.status}
                                    </Badge>
                                </div>

                                <div className="mt-6 flex items-center justify-between gap-3">
                                    <div className="flex flex-col items-center gap-2 text-center">
                                        <TeamBadge team={featured.teamA} size="lg" />
                                        <span className="font-display text-sm font-extrabold text-content">
                                            {featured.teamA?.shortName}
                                        </span>
                                    </div>
                                    <div className="text-center">
                                        <p className="stat-number font-display text-4xl font-extrabold text-content sm:text-5xl">
                                            {featuredInn ? `${featuredInn.totalRuns}/${featuredInn.wickets}` : 'VS'}
                                        </p>
                                        {featuredInn && (
                                            <p className="mt-1 stat-number text-xs font-bold text-lime">
                                                {featuredInn.overs} ov · CRR {featuredInn.runRate}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex flex-col items-center gap-2 text-center">
                                        <TeamBadge team={featured.teamB} size="lg" />
                                        <span className="font-display text-sm font-extrabold text-content">
                                            {featured.teamB?.shortName}
                                        </span>
                                    </div>
                                </div>

                                <div className="mt-6 grid grid-cols-2 gap-2.5">
                                    <Link
                                        to={`/matches/${featured.matchId}`}
                                        className="rounded-xl bg-primary px-4 py-2.5 text-center text-xs font-extrabold uppercase tracking-wider text-canvas hover:opacity-90"
                                    >
                                        Watch Ball-by-Ball
                                    </Link>
                                    <Link
                                        to="/predictions"
                                        className="rounded-xl border border-lime/35 bg-lime/10 px-4 py-2.5 text-center text-xs font-extrabold uppercase tracking-wider text-lime hover:bg-lime/20"
                                    >
                                        Predict Next Over
                                    </Link>
                                </div>

                                <p className="mt-4 text-center text-[11px] text-muted">
                                    {featured.venue}
                                </p>
                            </div>
                        ) : (
                            <div className="glass-panel rounded-3xl p-8 text-center">
                                <Activity className="mx-auto h-10 w-10 text-warning" />
                                <p className="mt-3 font-display text-lg font-bold text-content">Backend offline</p>
                                <p className="mt-1 text-sm text-muted">{error || 'Start backend & MongoDB to view the live simulated match.'}</p>
                            </div>
                        )}
                    </motion.div>
                </div>
            </section>

            {/* Live Now */}
            <section className="page-shell py-14">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <p className="section-kicker">Live Now</p>
                        <h2 className="mt-1 font-display text-2xl font-extrabold text-content sm:text-3xl">
                            On Air Right Now
                        </h2>
                    </div>
                    <Link to="/matches" className="text-xs font-bold uppercase tracking-wider text-primary hover:underline">
                        All Matches →
                    </Link>
                </div>
                <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {liveMatches.length > 0 ? (
                        liveMatches.map((m, idx) => <MatchCard key={m.matchId} match={m} index={idx} />)
                    ) : (
                        <div className="col-span-full rounded-2xl border border-white/[0.08] bg-card/50 p-6 text-sm text-muted">
                            {error || 'No live matches right now. Visit Matches to browse upcoming fixtures.'}
                        </div>
                    )}
                </div>
            </section>

            {/* Upcoming & Completed */}
            {(upcomingMatches.length > 0 || completedMatches.length > 0) && (
                <section className="page-shell pb-14 space-y-12">
                    {upcomingMatches.length > 0 && (
                        <div>
                            <p className="section-kicker">Fixtures</p>
                            <h2 className="mt-1 font-display text-2xl font-extrabold text-content">
                                Upcoming Matches
                            </h2>
                            <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                                {upcomingMatches.map((m, idx) => (
                                    <MatchCard key={m.matchId} match={m} index={idx} />
                                ))}
                            </div>
                        </div>
                    )}
                    {completedMatches.length > 0 && (
                        <div>
                            <p className="section-kicker">Archive</p>
                            <h2 className="mt-1 font-display text-2xl font-extrabold text-content">
                                Recently Completed
                            </h2>
                            <div className="mt-6 grid gap-5 md:grid-cols-2">
                                {completedMatches.map((m, idx) => (
                                    <MatchCard key={m.matchId} match={m} index={idx} />
                                ))}
                            </div>
                        </div>
                    )}
                </section>
            )}

            {/* Cricket Insights Feature Grid */}
            <section className="border-y border-white/[0.06] bg-surface/50 py-16">
                <div className="page-shell">
                    <div className="max-w-2xl">
                        <p className="section-kicker">Platform Highlights</p>
                        <h2 className="mt-1 font-display text-3xl font-extrabold text-content">
                            Built for a Million Concurrent Fans
                        </h2>
                    </div>
                    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {[
                            { icon: Zap, title: 'Lossless Replay', desc: 'Reconnecting fans replay every missed ball in exact sequence before switching back to live.', to: '/matches/demo' },
                            { icon: Target, title: 'Over Predictions', desc: 'Pick 0–5, 6–10, or 11+ before each over locks. 10 pts exact, 3 pts adjacent.', to: '/predictions' },
                            { icon: Bot, title: 'Grounded Ask AI', desc: 'Ask by text or voice. Every stat is verified against stored MongoDB match facts.', to: '/ask-the-match' },
                            { icon: MessageSquare, title: 'Moderated Chat', desc: 'Realtime stadium banter with 5/10s rate limits and automatic AI abuse blocking.', to: '/chat' },
                        ].map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.title}
                                    to={item.to}
                                    className="group rounded-2xl border border-white/[0.08] bg-card/80 p-5 transition-all hover:border-primary/40 hover:-translate-y-1"
                                >
                                    <span className="grid h-11 w-11 place-items-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                                        <Icon className="h-5 w-5" />
                                    </span>
                                    <h3 className="mt-4 font-display text-lg font-bold text-content group-hover:text-primary transition-colors">
                                        {item.title}
                                    </h3>
                                    <p className="mt-2 text-sm leading-relaxed text-muted">{item.desc}</p>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Tournament Spotlight & Leaderboard Preview */}
            <section className="page-shell py-16 grid gap-10 lg:grid-cols-2 lg:items-start">
                <div>
                    <p className="section-kicker">Tournament Spotlight</p>
                    <h2 className="mt-1 font-display text-2xl font-extrabold text-content sm:text-3xl">
                        Demo Leagues &amp; Formats
                    </h2>
                    <div className="mt-6 space-y-4">
                        {DEMO_TOURNAMENTS.map((t) => (
                            <div key={t.name} className="rounded-2xl border border-white/[0.08] bg-card/70 p-5">
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="font-display text-base font-extrabold text-content">{t.name}</h3>
                                    <Badge variant="lime">{t.format}</Badge>
                                </div>
                                <p className="mt-2 text-sm text-muted">{t.description}</p>
                                <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-primary">
                                    {t.season} · {t.teams} Fictional Teams
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                <div>
                    <div className="flex items-end justify-between gap-4">
                        <div>
                            <p className="section-kicker">Leaderboard</p>
                            <h2 className="mt-1 font-display text-2xl font-extrabold text-content sm:text-3xl">
                                Top Predictors
                            </h2>
                        </div>
                        <Link to="/leaderboard" className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-lime hover:underline">
                            <Trophy className="h-3.5 w-3.5" /> Full Standings
                        </Link>
                    </div>
                    <div className="mt-6">
                        {leaders.length > 0 ? (
                            <Podium leaders={leaders} />
                        ) : (
                            <div className="rounded-2xl border border-white/[0.08] bg-card/60 p-8 text-center text-sm text-muted">
                                Leaderboard updates live as predictions are scored.
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Community CTA */}
            <section className="page-shell pb-16">
                <div className="relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-r from-[#0f2622] via-card to-[#182611] p-8 sm:p-12 text-center">
                    <Sparkles className="mx-auto h-7 w-7 text-lime" />
                    <h2 className="mt-4 font-display text-3xl font-extrabold text-content sm:text-4xl">
                        Join the Live Stadium Crowd
                    </h2>
                    <p className="mx-auto mt-3 max-w-xl text-sm text-muted sm:text-base">
                        Create a free fan account to lock in over predictions, climb the live leaderboard, and react ball-by-ball in moderated chat.
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                        <Link
                            to="/register"
                            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-primary to-lime px-6 py-3 text-sm font-extrabold text-canvas hover:opacity-90"
                        >
                            Create Free Fan Account
                        </Link>
                        <Link
                            to="/matches/demo"
                            className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-6 py-3 text-sm font-bold text-content hover:border-primary/40"
                        >
                            <ShieldCheck className="h-4 w-4 text-primary" />
                            Explore Demo Match
                        </Link>
                    </div>
                </div>
            </section>
        </main>
    );
}
