import { useEffect, useState } from 'react';
import { History, Target } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { matchService } from '../services/matchService';
import { predictionService } from '../services/predictionService';
import PredictionCard from '../components/predictions/PredictionCard';
import Badge from '../components/common/Badge';
import LoadingState from '../components/common/LoadingState';
import { useMatchSocket } from '../hooks/useMatchSocket';

export default function PredictionsPage() {
    const { isAuthenticated } = useAuth();
    const [matchId, setMatchId] = useState('demo');
    const [scoreboard, setScoreboard] = useState(null);
    const [myPredictions, setMyPredictions] = useState([]);
    const [distribution, setDistribution] = useState({ '0-5': 0, '6-10': 0, '11+': 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        async function load() {
            setLoading(true);
            try {
                const [sb, all] = await Promise.all([
                    matchService.getScoreboard(matchId),
                    predictionService.getAll(matchId),
                ]);
                if (!active) return;
                setScoreboard(sb);
                setDistribution(all.distribution || { '0-5': 0, '6-10': 0, '11+': 0 });
                if (isAuthenticated) {
                    const mine = await predictionService.getMine(matchId);
                    if (active) setMyPredictions(mine);
                }
            } finally {
                if (active) setLoading(false);
            }
        }
        load();
        return () => {
            active = false;
        };
    }, [matchId, isAuthenticated]);

    useMatchSocket(matchId, {
        onScoreboard: (sb) => setScoreboard(sb),
        onPredictionScored: () => {
            if (isAuthenticated) {
                predictionService.getMine(matchId).then(setMyPredictions).catch(() => {});
            }
            predictionService
                .getAll(matchId)
                .then((all) => setDistribution(all.distribution || { '0-5': 0, '6-10': 0, '11+': 0 }))
                .catch(() => {});
        },
    });

    const totalVotes = Math.max(1, (distribution['0-5'] || 0) + (distribution['6-10'] || 0) + (distribution['11+'] || 0));

    return (
        <main className="page-shell flex-1 py-10">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="section-kicker flex items-center gap-1.5">
                        <Target className="h-3.5 w-3.5" /> Free Fan Engagement
                    </p>
                    <h1 className="mt-1 font-display text-3xl font-extrabold text-content sm:text-4xl">
                        Over Predictions
                    </h1>
                    <p className="mt-1 text-sm text-muted">
                        Predict total runs scored in the upcoming over. 10 pts exact · 3 pts adjacent · 0 pts otherwise.
                    </p>
                </div>
                <select
                    value={matchId}
                    onChange={(e) => setMatchId(e.target.value)}
                    aria-label="Select match"
                    className="rounded-xl border border-white/10 bg-card px-4 py-2.5 text-sm font-semibold text-content"
                >
                    <option value="demo">Live Demo Match (demo)</option>
                </select>
            </div>

            {loading ? (
                <div className="mt-8">
                    <LoadingState label="Loading upcoming over..." />
                </div>
            ) : (
                <div className="mt-8 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
                    <div className="space-y-6">
                        <PredictionCard
                            matchId={matchId}
                            upcomingOver={scoreboard?.upcomingPredictionOver}
                            myPredictions={myPredictions}
                            onSubmitted={(pred) => setMyPredictions((prev) => [pred, ...prev])}
                        />

                        {/* Prediction History */}
                        <div className="rounded-2xl border border-white/[0.08] bg-card/75 p-5">
                            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-content">
                                <History className="h-4 w-4 text-primary" /> Your Prediction History
                            </h2>
                            {!isAuthenticated ? (
                                <p className="mt-3 text-sm text-muted">Log in to track your predictions and points.</p>
                            ) : myPredictions.length === 0 ? (
                                <p className="mt-3 text-sm text-muted">No predictions submitted yet for this match.</p>
                            ) : (
                                <div className="mt-4 space-y-2.5">
                                    {myPredictions.map((p) => (
                                        <div
                                            key={p._id}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-surface/70 px-4 py-3 text-sm"
                                        >
                                            <div>
                                                <span className="font-bold text-content">
                                                    Inn {p.innings} · Over {p.over}
                                                </span>
                                                <span className="ml-2 text-xs text-muted">
                                                    Pick: <strong className="text-lime">{p.bucket}</strong>
                                                    {p.actualBucket ? ` · Actual: ${p.actualBucket}` : ''}
                                                </span>
                                            </div>
                                            <Badge variant={p.status === 'scored' ? (p.points === 10 ? 'live' : p.points === 3 ? 'lime' : 'neutral') : 'warning'}>
                                                {p.status === 'scored' ? `+${p.points} pts` : p.status}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Crowd split */}
                    <div className="rounded-2xl border border-white/[0.08] bg-card/75 p-5 h-fit">
                        <h3 className="font-display text-base font-extrabold text-content">Crowd Split</h3>
                        <p className="mt-1 text-xs text-muted">Current pending picks across buckets</p>
                        <div className="mt-5 space-y-4">
                            {['0-5', '6-10', '11+'].map((bucket) => {
                                const count = distribution[bucket] || 0;
                                const pct = Math.round((count / totalVotes) * 100);
                                return (
                                    <div key={bucket}>
                                        <div className="flex justify-between text-xs font-bold">
                                            <span className="text-content">{bucket} runs</span>
                                            <span className="stat-number text-primary">{count} ({pct}%)</span>
                                        </div>
                                        <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-primary to-lime transition-all duration-500"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
