import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Info, ListChecks, Radio, Sparkles, Users } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useMatchSocket } from '../hooks/useMatchSocket';
import { matchService } from '../services/matchService';
import { chatService } from '../services/chatService';
import { predictionService } from '../services/predictionService';
import ScoreboardHero from '../components/scoreboard/ScoreboardHero';
import EventBurst from '../components/scoreboard/EventBurst';
import CommentaryFeed from '../components/commentary/CommentaryFeed';
import ScorecardTable from '../components/scoreboard/ScorecardTable';
import PredictionCard from '../components/predictions/PredictionCard';
import ChatRoom from '../components/chat/ChatRoom';
import AskMatchChat from '../components/ai/AskMatchChat';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import TeamBadge from '../components/common/TeamBadge';
import { cn } from '../utils/cn';

const TABS = [
    { id: 'overview', label: 'Overview', icon: Radio },
    { id: 'commentary', label: 'Commentary', icon: Sparkles },
    { id: 'scorecard', label: 'Scorecard', icon: ListChecks },
    { id: 'statistics', label: 'Statistics', icon: BarChart3 },
    { id: 'xi', label: 'Playing XI', icon: Users },
    { id: 'info', label: 'Match Info', icon: Info },
];

export default function MatchCentrePage() {
    const { matchId = 'demo' } = useParams();
    const { isAuthenticated, user } = useAuth();
    const { pushToast } = useToast();

    const [activeTab, setActiveTab] = useState('overview');
    const [detail, setDetail] = useState(null);
    const [scoreboard, setScoreboard] = useState(null);
    const [commentary, setCommentary] = useState([]);
    const [scorecard, setScorecard] = useState(null);
    const [statistics, setStatistics] = useState(null);
    const [chatMessages, setChatMessages] = useState([]);
    const [myPredictions, setMyPredictions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [offline, setOffline] = useState(!navigator.onLine);
    const [eventBurst, setEventBurst] = useState(null);
    const [notificationsEnabled, setNotificationsEnabled] = useState(false);

    const cacheKey = `krikbuzz.scorecard.${matchId}`;

    const triggerBurst = useCallback((kind, subtitle) => {
        const id = Date.now();
        setEventBurst({ id, kind, subtitle });
        setTimeout(() => {
            setEventBurst((prev) => (prev?.id === id ? null : prev));
        }, 2800);
    }, []);

    const notifyWicket = useCallback(
        (ball) => {
            if (notificationsEnabled && 'Notification' in window && Notification.permission === 'granted') {
                new Notification(`WICKET! ${matchId.toUpperCase()}`, {
                    body: `${ball.bowlerName} dismissed ${ball.batsmanName} (${ball.totalRunsAfter}/${ball.wicketsAfter})`,
                });
            }
        },
        [notificationsEnabled, matchId],
    );

    const refreshSecondary = useCallback(async () => {
        try {
            const [sc, stats] = await Promise.all([
                matchService.getScorecard(matchId),
                matchService.getStatistics(matchId),
            ]);
            setScorecard(sc);
            setStatistics(stats);
        } catch {
            // Keep prior data on transient errors.
        }
    }, [matchId]);

    useEffect(() => {
        const goOffline = () => setOffline(true);
        const goOnline = () => setOffline(false);
        window.addEventListener('offline', goOffline);
        window.addEventListener('online', goOnline);
        return () => {
            window.removeEventListener('offline', goOffline);
            window.removeEventListener('online', goOnline);
        };
    }, []);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');

        async function load() {
            try {
                const [det, comm, sc, stats, chat] = await Promise.all([
                    matchService.getDetail(matchId),
                    matchService.getCommentary(matchId, { limit: 60 }),
                    matchService.getScorecard(matchId),
                    matchService.getStatistics(matchId),
                    chatService.getHistory(matchId, 60),
                ]);
                if (!active) return;
                setDetail(det);
                setScoreboard(det);
                setCommentary(comm);
                setScorecard(sc);
                setStatistics(stats);
                setChatMessages(chat);
                try {
                    localStorage.setItem(cacheKey, JSON.stringify(det));
                } catch {
                    // Storage quota ignored.
                }
            } catch {
                // Offline fallback for PWA scorecard!
                try {
                    const cached = localStorage.getItem(cacheKey);
                    if (cached && active) {
                        const parsed = JSON.parse(cached);
                        setDetail(parsed);
                        setScoreboard(parsed);
                        setOffline(true);
                        setLoading(false);
                        return;
                    }
                } catch {
                    // Fall through to error state.
                }
                if (active) setError(`Match "${matchId}" could not be loaded.`);
            } finally {
                if (active) setLoading(false);
            }
        }
        load();
        return () => {
            active = false;
        };
    }, [matchId, cacheKey]);

    useEffect(() => {
        if (!isAuthenticated) {
            setMyPredictions([]);
            return;
        }
        predictionService
            .getMine(matchId)
            .then(setMyPredictions)
            .catch(() => {});
    }, [matchId, isAuthenticated]);

    const { connectionState, lastSeq } = useMatchSocket(matchId, {
        onBall: (ball) => {
            setCommentary((prev) => {
                if (prev.some((c) => c.seq === ball.seq)) return prev;
                return [
                    {
                        id: `live_${ball.seq}`,
                        seq: ball.seq,
                        text: ball.commentary || 'Live delivery bowled — generating AI commentary...',
                        provider: 'live',
                        ball,
                    },
                    ...prev,
                ].slice(0, 120);
            });

            if (!ball.replayed) {
                if (ball.isWicket) {
                    triggerBurst('WICKET', `${ball.bowlerName} gets ${ball.batsmanName}!`);
                    notifyWicket(ball);
                } else if (ball.batterRuns === 6) {
                    triggerBurst('SIX', `${ball.batsmanName} clears the ropes!`);
                } else if (ball.batterRuns === 4) {
                    triggerBurst('FOUR', `${ball.batsmanName} finds the boundary!`);
                }
            }
            if (activeTab === 'scorecard' || activeTab === 'statistics' || ball.isWicket || ball.ball === 6) {
                refreshSecondary();
            }
        },
        onScoreboard: (sb) => {
            setScoreboard(sb);
            try {
                localStorage.setItem(cacheKey, JSON.stringify({ ...detail, ...sb }));
            } catch {
                // Ignore.
            }
        },
        onCommentary: (entry) => {
            setCommentary((prev) => {
                const idx = prev.findIndex((c) => c.seq === entry.seq);
                if (idx >= 0) {
                    const copy = [...prev];
                    copy[idx] = { ...copy[idx], ...entry };
                    return copy;
                }
                return [entry, ...prev].slice(0, 120);
            });
        },
        onChat: (msg) => {
            setChatMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        },
        onPredictionScored: (payload) => {
            const mine = payload.results?.find((r) => user && r.userId === String(user.id || user._id));
            if (mine) {
                pushToast({
                    title: mine.points === 10 ? 'Exact Prediction! +10 pts' : mine.points === 3 ? 'Close Call! +3 pts' : 'Over Scored',
                    message: `Over ${payload.over} finished at ${payload.actualRunsInOver} runs (${mine.actualBucket}).`,
                    variant: mine.points > 0 ? 'event' : 'info',
                });
                predictionService.getMine(matchId).then(setMyPredictions).catch(() => {});
            }
        },
        onInningsSummary: (summary) => {
            pushToast({
                title: `Innings ${summary.inningsNumber} Summary`,
                message: summary.summary,
                variant: 'event',
                duration: 7000,
            });
            refreshSecondary();
        },
        onMatchReset: (payload) => {
            setScoreboard(payload.scoreboard);
            setCommentary([]);
            refreshSecondary();
            pushToast({
                title: 'New Demo Match Cycle',
                message: 'A fresh simulated match has begun with monotonic ball sequence.',
                variant: 'info',
            });
        },
    });

    const toggleNotifications = async () => {
        if (!('Notification' in window)) {
            pushToast({ title: 'Unsupported', message: 'Browser notifications are not supported on this device.', variant: 'warning' });
            return;
        }
        if (notificationsEnabled) {
            setNotificationsEnabled(false);
            return;
        }
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
            setNotificationsEnabled(true);
            pushToast({ title: 'Wicket alerts enabled', message: 'You will be notified whenever a wicket falls.', variant: 'success' });
        } else {
            pushToast({ title: 'Permission denied', message: 'Enable notifications in your browser settings for wicket alerts.', variant: 'warning' });
        }
    };

    if (loading) {
        return (
            <main className="page-shell flex-1 py-12">
                <LoadingState label="Opening Match Centre..." />
            </main>
        );
    }

    if (error || !scoreboard) {
        return (
            <main className="page-shell flex-1 py-12">
                <ErrorState message={error || 'Match not found.'} onRetry={() => window.location.reload()} />
            </main>
        );
    }

    return (
        <main className="page-shell flex-1 py-6 sm:py-8">
            <EventBurst event={eventBurst} />

            <ScoreboardHero
                scoreboard={scoreboard}
                connectionState={connectionState}
                lastSeq={lastSeq || scoreboard.lastSeq || 0}
                notificationsEnabled={notificationsEnabled}
                onToggleNotifications={toggleNotifications}
                offline={offline}
            />

            {/* Tabs */}
            <div className="mt-6 flex gap-1.5 overflow-x-auto pb-2" role="tablist" aria-label="Match centre views">
                {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            role="tab"
                            aria-selected={active}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={cn(
                                'inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all',
                                active
                                    ? 'border-primary/50 bg-primary/15 text-primary'
                                    : 'border-white/[0.08] bg-card/60 text-muted hover:text-content',
                            )}
                        >
                            <Icon className="h-3.5 w-3.5" />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.55fr_1fr]">
                {/* Primary content */}
                <div className="space-y-6 min-w-0">
                    {activeTab === 'overview' && (
                        <>
                            <PredictionCard
                                matchId={matchId}
                                upcomingOver={scoreboard.upcomingPredictionOver}
                                myPredictions={myPredictions}
                                onSubmitted={(p) => setMyPredictions((prev) => [p, ...prev])}
                            />
                            <div>
                                <div className="mb-3 flex items-center justify-between">
                                    <h2 className="font-display text-lg font-extrabold text-content">
                                        Latest Commentary
                                    </h2>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('commentary')}
                                        className="text-xs font-bold uppercase tracking-wider text-primary hover:underline"
                                    >
                                        View All →
                                    </button>
                                </div>
                                <CommentaryFeed items={commentary} compact />
                            </div>
                        </>
                    )}

                    {activeTab === 'commentary' && <CommentaryFeed items={commentary} />}

                    {activeTab === 'scorecard' && <ScorecardTable scorecard={scorecard} />}

                    {activeTab === 'statistics' && (
                        <div className="space-y-6">
                            {statistics?.aiSummaries?.length > 0 && (
                                <div className="space-y-3">
                                    <h3 className="font-display text-lg font-extrabold text-content flex items-center gap-2">
                                        <Sparkles className="h-4 w-4 text-lime" /> AI Innings Highlights
                                    </h3>
                                    {statistics.aiSummaries.map((s) => (
                                        <div key={s._id} className="rounded-2xl border border-lime/25 bg-lime/[0.06] p-5">
                                            <p className="text-sm font-semibold text-content">{s.summary}</p>
                                            <ul className="mt-3 space-y-1.5 text-sm text-muted">
                                                {(s.highlights || []).map((h, i) => (
                                                    <li key={i} className="flex gap-2">
                                                        <span className="text-lime font-bold">{i + 1}.</span>
                                                        <span>{h}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="grid gap-4 sm:grid-cols-2">
                                {(statistics?.overByOver || []).map((inn) => {
                                    const maxRuns = Math.max(12, ...inn.overs.map((o) => o.runs));
                                    return (
                                        <div key={inn.inningsNumber} className="rounded-2xl border border-white/[0.08] bg-card/75 p-5">
                                            <h4 className="font-display text-sm font-bold text-content">
                                                Innings {inn.inningsNumber} · {inn.battingTeam} Run Progression
                                            </h4>
                                            <div className="mt-4 flex items-end gap-2 h-40">
                                                {inn.overs.length === 0 ? (
                                                    <p className="text-xs text-muted">No completed overs yet.</p>
                                                ) : (
                                                    inn.overs.map((o) => (
                                                        <div key={o.over} className="flex flex-1 flex-col items-center gap-1.5">
                                                            <span className="stat-number text-[10px] font-bold text-content">
                                                                {o.runs}
                                                            </span>
                                                            <div
                                                                className="w-full rounded-t-lg transition-all"
                                                                style={{
                                                                    height: `${Math.max(12, (o.runs / maxRuns) * 110)}px`,
                                                                    background: o.wickets > 0 ? '#FF5D65' : inn.primaryColor || '#16C784',
                                                                }}
                                                                title={`Over ${o.over}: ${o.runs} runs, ${o.wickets} wkts`}
                                                            />
                                                            <span className="stat-number text-[10px] text-muted">Ov {o.over}</span>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {activeTab === 'xi' && (
                        <div className="grid gap-5 md:grid-cols-2">
                            {[
                                { team: detail?.teamA, squad: detail?.playingXI?.teamA || [] },
                                { team: detail?.teamB, squad: detail?.playingXI?.teamB || [] },
                            ].map(({ team, squad }) => (
                                <div key={team?.shortName || Math.random()} className="rounded-2xl border border-white/[0.08] bg-card/75 p-5">
                                    <div className="flex items-center gap-3 border-b border-white/[0.06] pb-3">
                                        <TeamBadge team={team} size="sm" />
                                        <h3 className="font-display text-base font-extrabold text-content">{team?.name}</h3>
                                    </div>
                                    <ul className="mt-3 divide-y divide-white/[0.04]">
                                        {squad.map((p) => (
                                            <li key={p._id} className="flex items-center justify-between py-2.5 text-sm">
                                                <span className="font-medium text-content">{p.name}</span>
                                                <span className="text-[11px] uppercase tracking-wider text-muted">{p.role}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    )}

                    {activeTab === 'info' && (
                        <div className="rounded-2xl border border-white/[0.08] bg-card/75 p-6 space-y-3 text-sm">
                            <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2.5">
                                <span className="text-muted">Match ID</span>
                                <span className="font-mono text-content">{detail?.matchId}</span>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2.5">
                                <span className="text-muted">Tournament</span>
                                <span className="font-semibold text-content">{detail?.tournament}</span>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2.5">
                                <span className="text-muted">Venue</span>
                                <span className="font-semibold text-content">{detail?.venue}</span>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-2.5">
                                <span className="text-muted">Format</span>
                                <span className="font-semibold text-content">{detail?.maxOvers} overs per innings</span>
                            </div>
                            <div className="flex justify-between gap-4">
                                <span className="text-muted">Data Source</span>
                                <span className="font-semibold text-lime">
                                    {detail?.isDemoMatch ? 'Simulated Demo Match Engine' : 'Official Stored Match'}
                                </span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right interactive deck */}
                <aside className="space-y-6">
                    <ChatRoom
                        matchId={matchId}
                        messages={chatMessages}
                        connectionState={connectionState}
                        onMessageSent={(msg) =>
                            setChatMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]))
                        }
                    />
                    <AskMatchChat matchId={matchId} compact />
                </aside>
            </div>
        </main>
    );
}
