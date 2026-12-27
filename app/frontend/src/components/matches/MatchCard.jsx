import { motion } from 'framer-motion';
import { ArrowRight, Calendar, MapPin, Radio } from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import TeamBadge from '../common/TeamBadge';

export default function MatchCard({ match, index = 0 }) {
    const isLive = match.status === 'live';
    const isCompleted = match.status === 'completed';
    const inn1 = match.innings?.find((i) => i.inningsNumber === 1);
    const inn2 = match.innings?.find((i) => i.inningsNumber === 2);

    const scoreForTeam = (team) => {
        if (!team) return null;
        const found = match.innings?.find(
            (i) => i.battingTeam?.shortName === team.shortName,
        );
        return found ? `${found.totalRuns}/${found.wickets}` : null;
    };

    const oversForTeam = (team) => {
        if (!team) return null;
        const found = match.innings?.find(
            (i) => i.battingTeam?.shortName === team.shortName,
        );
        return found ? `(${found.overs})` : null;
    };

    return (
        <motion.article
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.3) }}
            whileHover={{ y: -4 }}
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-card/95 via-surface/90 to-canvas/90 p-5 shadow-panel transition-colors hover:border-primary/35"
        >
            {isLive && (
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent" />
            )}

            <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                    {match.tournament}
                </span>
                <div className="flex items-center gap-1.5">
                    {match.isDemoMatch && (
                        <Badge variant="warning" className="text-[9px]">
                            SIM
                        </Badge>
                    )}
                    {isLive ? (
                        <Badge variant="live">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-live-pulse" />
                            Live
                        </Badge>
                    ) : isCompleted ? (
                        <Badge variant="neutral">Result</Badge>
                    ) : (
                        <Badge variant="lime">Upcoming</Badge>
                    )}
                </div>
            </div>

            <div className="mt-5 space-y-3">
                {[match.teamA, match.teamB].map((team) => {
                    const score = scoreForTeam(team);
                    const overs = oversForTeam(team);
                    return (
                        <div key={team?.shortName || Math.random()} className="flex items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                                <TeamBadge team={team} size="md" />
                                <div className="min-w-0">
                                    <p className="truncate font-display text-sm font-bold text-content sm:text-base">
                                        {team?.name}
                                    </p>
                                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                                        {team?.shortName}
                                    </p>
                                </div>
                            </div>
                            <div className="text-right stat-number">
                                {score ? (
                                    <>
                                        <span className="font-display text-lg font-extrabold text-content">
                                            {score}
                                        </span>
                                        <span className="ml-1.5 text-xs text-muted">{overs}</span>
                                    </>
                                ) : (
                                    <span className="text-xs text-muted">—</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mt-5 flex-1 border-t border-white/[0.06] pt-3.5 text-xs text-muted">
                {match.result ? (
                    <p className="font-semibold text-lime">{match.result}</p>
                ) : isLive && inn2?.target ? (
                    <p className="font-semibold text-primary">
                        Target {inn2.target} · Need {Math.max(0, inn2.target - inn2.totalRuns)} runs
                    </p>
                ) : isLive && inn1 ? (
                    <p className="flex items-center gap-1.5 font-medium text-content/90">
                        <Radio className="h-3.5 w-3.5 text-primary" />
                        CRR {inn1.runRate} · {inn1.battingTeam?.shortName} batting
                    </p>
                ) : (
                    <p className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(match.scheduledAt).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                        })}
                    </p>
                )}
                <p className="mt-1.5 flex items-center gap-1.5 truncate text-[11px]">
                    <MapPin className="h-3 w-3 shrink-0" />
                    {match.venue}
                </p>
            </div>

            <Link
                to={`/matches/${match.matchId}`}
                className="mt-4 inline-flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-content transition-all group-hover:border-primary/40 group-hover:bg-primary/10 group-hover:text-primary"
            >
                {isLive ? 'Open Live Match Centre' : isCompleted ? 'View Scorecard' : 'Match Preview'}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
        </motion.article>
    );
}
