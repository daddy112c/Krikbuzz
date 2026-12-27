import { useState } from 'react';
import { cn } from '../../utils/cn';
import EmptyState from '../common/EmptyState';

export default function ScorecardTable({ scorecard }) {
    const inningsList = scorecard?.innings || [];
    const [activeIdx, setActiveIdx] = useState(Math.max(0, inningsList.length - 1));

    if (!inningsList.length) {
        return <EmptyState title="No scorecard yet" description="Scorecard populates automatically once the first ball is bowled." />;
    }

    const active = inningsList[Math.min(activeIdx, inningsList.length - 1)];

    return (
        <div className="space-y-6">
            {inningsList.length > 1 && (
                <div className="flex gap-2">
                    {inningsList.map((inn, idx) => (
                        <button
                            key={inn.inningsNumber}
                            type="button"
                            onClick={() => setActiveIdx(idx)}
                            className={cn(
                                'rounded-xl border px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors',
                                activeIdx === idx
                                    ? 'border-primary/50 bg-primary/15 text-primary'
                                    : 'border-white/10 bg-white/[0.03] text-muted hover:text-content',
                            )}
                        >
                            {inn.battingTeam?.shortName} · {inn.totalRuns}/{inn.wickets} ({inn.overs})
                        </button>
                    ))}
                </div>
            )}

            {/* Batting Table */}
            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-card/70">
                <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
                    <h3 className="font-display text-sm font-bold text-content">
                        {active.battingTeam?.name} Batting
                    </h3>
                    <span className="stat-number text-sm font-bold text-primary">
                        {active.totalRuns}/{active.wickets} ({active.overs})
                    </span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] text-left text-sm">
                        <thead>
                            <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-muted">
                                <th className="px-5 py-3">Batter</th>
                                <th className="px-3 py-3 text-right">R</th>
                                <th className="px-3 py-3 text-right">B</th>
                                <th className="px-3 py-3 text-right">4s</th>
                                <th className="px-3 py-3 text-right">6s</th>
                                <th className="px-5 py-3 text-right">SR</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.04]">
                            {active.batting?.filter((b) => b.hasBatted).map((b) => (
                                <tr key={b.playerId} className="hover:bg-white/[0.02]">
                                    <td className="px-5 py-3">
                                        <p className="font-semibold text-content">
                                            {b.name}{' '}
                                            {b.isStriker && !b.isOut && <span className="text-lime">*</span>}
                                        </p>
                                        <p className="text-xs text-muted">{b.dismissal || 'not out'}</p>
                                    </td>
                                    <td className="px-3 py-3 text-right stat-number font-bold text-content">{b.runs}</td>
                                    <td className="px-3 py-3 text-right stat-number text-muted">{b.balls}</td>
                                    <td className="px-3 py-3 text-right stat-number text-muted">{b.fours}</td>
                                    <td className="px-3 py-3 text-right stat-number text-muted">{b.sixes}</td>
                                    <td className="px-5 py-3 text-right stat-number text-primary">{b.strikeRate.toFixed(1)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="flex flex-wrap justify-between gap-2 border-t border-white/[0.06] bg-white/[0.02] px-5 py-3 text-xs text-muted">
                    <span>
                        Extras: <strong className="text-content">{active.extras?.total || 0}</strong>{' '}
                        (wd {active.extras?.wides || 0}, nb {active.extras?.noBalls || 0}, b {active.extras?.byes || 0}, lb {active.extras?.legByes || 0})
                    </span>
                    <span className="stat-number">CRR {active.runRate.toFixed(2)}</span>
                </div>
            </div>

            {/* Bowling Table */}
            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-card/70">
                <div className="border-b border-white/[0.06] px-5 py-3.5">
                    <h3 className="font-display text-sm font-bold text-content">
                        {active.bowlingTeam?.name} Bowling
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] text-left text-sm">
                        <thead>
                            <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-muted">
                                <th className="px-5 py-3">Bowler</th>
                                <th className="px-3 py-3 text-right">O</th>
                                <th className="px-3 py-3 text-right">R</th>
                                <th className="px-3 py-3 text-right">W</th>
                                <th className="px-3 py-3 text-right">Wd/Nb</th>
                                <th className="px-5 py-3 text-right">Econ</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.04]">
                            {active.bowling?.map((bw) => (
                                <tr key={bw.playerId} className="hover:bg-white/[0.02]">
                                    <td className="px-5 py-3 font-semibold text-content">{bw.name}</td>
                                    <td className="px-3 py-3 text-right stat-number text-muted">{bw.overs}</td>
                                    <td className="px-3 py-3 text-right stat-number text-muted">{bw.runsConceded}</td>
                                    <td className="px-3 py-3 text-right stat-number font-bold text-primary">{bw.wickets}</td>
                                    <td className="px-3 py-3 text-right stat-number text-muted">{bw.wides}/{bw.noBalls}</td>
                                    <td className="px-5 py-3 text-right stat-number text-content">{bw.economy.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Fall of wickets */}
            {active.fallOfWickets?.length > 0 && (
                <div className="rounded-2xl border border-white/[0.08] bg-card/60 p-5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted">Fall of Wickets</h4>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {active.fallOfWickets.map((fow) => (
                            <span
                                key={fow.wicketNumber}
                                className="rounded-xl border border-danger/25 bg-danger/10 px-3 py-1.5 text-xs text-content"
                            >
                                <strong className="text-danger">{fow.score}</strong> ({fow.batterName}, {fow.over} ov)
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
