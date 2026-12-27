import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import Podium from '../components/leaderboard/Podium';
import LoadingState from '../components/common/LoadingState';
import { leaderboardService } from '../services/leaderboardService';
import { useMatchSocket } from '../hooks/useMatchSocket';
import { cn } from '../utils/cn';

const PERIODS = [
    { id: 'global', label: 'Global' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'monthly', label: 'Monthly' },
    { id: 'match', label: 'Live Demo Match' },
];

export default function LeaderboardPage() {
    const [period, setPeriod] = useState('global');
    const [leaders, setLeaders] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchLeaders = async (selected) => {
        setLoading(true);
        try {
            const list =
                selected === 'match'
                    ? await leaderboardService.getMatch('demo')
                    : await leaderboardService.getGlobal(selected, 50);
            setLeaders(list);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLeaders(period);
    }, [period]);

    useMatchSocket('demo', {
        onLeaderboardUpdated: () => {
            fetchLeaders(period);
        },
    });

    return (
        <main className="page-shell flex-1 py-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="section-kicker flex items-center gap-1.5">
                        <Trophy className="h-3.5 w-3.5" /> Live Standings
                    </p>
                    <h1 className="mt-1 font-display text-3xl font-extrabold text-content sm:text-4xl">
                        Prediction Leaderboard
                    </h1>
                </div>

                <div className="flex flex-wrap gap-1.5">
                    {PERIODS.map((p) => (
                        <button
                            key={p.id}
                            type="button"
                            onClick={() => setPeriod(p.id)}
                            className={cn(
                                'rounded-xl border px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-colors',
                                period === p.id
                                    ? 'border-lime/50 bg-lime/15 text-lime'
                                    : 'border-white/10 bg-white/[0.03] text-muted hover:text-content',
                            )}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="mt-8">
                    <LoadingState label="Ranking top predictors..." />
                </div>
            ) : (
                <div className="mt-8 space-y-8">
                    <Podium leaders={leaders} />

                    <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-card/75 shadow-panel">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[540px] text-left text-sm">
                                <thead>
                                    <tr className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-muted">
                                        <th className="px-5 py-3.5">Rank</th>
                                        <th className="px-5 py-3.5">Fan</th>
                                        <th className="px-3 py-3.5 text-right">Points</th>
                                        <th className="px-3 py-3.5 text-right">Exact Hits</th>
                                        <th className="px-5 py-3.5 text-right">Accuracy</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/[0.04]">
                                    {leaders.map((row) => (
                                        <tr key={row.userId} className="hover:bg-white/[0.02]">
                                            <td className="px-5 py-3.5 stat-number font-display font-extrabold text-muted">
                                                #{row.rank}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-primary/30 bg-primary/10 font-display text-xs font-extrabold text-primary">
                                                        {row.avatar || row.name?.slice(0, 2).toUpperCase()}
                                                    </span>
                                                    <div>
                                                        <p className="font-semibold text-content">{row.username || row.name}</p>
                                                        <p className="text-xs text-muted">{row.name}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-3 py-3.5 text-right stat-number font-display text-base font-extrabold text-lime">
                                                {row.points ?? row.totalPoints ?? 0}
                                            </td>
                                            <td className="px-3 py-3.5 text-right stat-number text-content">
                                                {row.correctPredictions ?? 0}
                                            </td>
                                            <td className="px-5 py-3.5 text-right stat-number text-primary font-semibold">
                                                {row.accuracy ?? 0}%
                                            </td>
                                        </tr>
                                    ))}
                                    {leaders.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="px-5 py-10 text-center text-muted">
                                                No scored predictions yet for this timeframe.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
