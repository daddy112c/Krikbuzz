import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import MatchCard from '../components/matches/MatchCard';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import EmptyState from '../components/common/EmptyState';
import { matchService } from '../services/matchService';
import { cn } from '../utils/cn';

const FILTERS = [
    { value: 'all', label: 'All' },
    { value: 'live', label: 'Live' },
    { value: 'scheduled', label: 'Upcoming' },
    { value: 'completed', label: 'Completed' },
];

export default function MatchesPage() {
    const [matches, setMatches] = useState([]);
    const [status, setStatus] = useState('all');
    const [tournament, setTournament] = useState('all');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        async function load() {
            try {
                const list = await matchService.list();
                if (active) setMatches(list);
            } catch {
                if (active) setError('Unable to load matches. Check that backend and MongoDB are running.');
            } finally {
                if (active) setLoading(false);
            }
        }
        load();
        return () => {
            active = false;
        };
    }, []);

    const tournaments = useMemo(() => {
        const set = new Set(matches.map((m) => m.tournament));
        return ['all', ...Array.from(set)];
    }, [matches]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return matches.filter((m) => {
            if (status !== 'all' && m.status !== status) return false;
            if (tournament !== 'all' && m.tournament !== tournament) return false;
            if (q) {
                const hay = `${m.matchId} ${m.tournament} ${m.venue} ${m.teamA?.name} ${m.teamB?.name} ${m.teamA?.shortName} ${m.teamB?.shortName}`.toLowerCase();
                return hay.includes(q);
            }
            return true;
        });
    }, [matches, status, tournament, search]);

    return (
        <main className="page-shell flex-1 py-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="section-kicker">Match Centre</p>
                    <h1 className="mt-1 font-display text-3xl font-extrabold text-content sm:text-4xl">
                        Matches &amp; Fixtures
                    </h1>
                </div>
                <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search team, venue, match..."
                        aria-label="Search matches"
                        className="w-full rounded-xl border border-white/10 bg-card/80 py-2.5 pl-10 pr-4 text-sm text-content placeholder:text-muted focus:border-primary/50 focus:outline-none"
                    />
                </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                    {FILTERS.map((f) => (
                        <button
                            key={f.value}
                            type="button"
                            onClick={() => setStatus(f.value)}
                            className={cn(
                                'rounded-xl border px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors',
                                status === f.value
                                    ? 'border-primary/50 bg-primary/15 text-primary'
                                    : 'border-white/10 bg-white/[0.03] text-muted hover:text-content',
                            )}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                <select
                    value={tournament}
                    onChange={(e) => setTournament(e.target.value)}
                    aria-label="Filter by tournament"
                    className="rounded-xl border border-white/10 bg-card/90 px-3.5 py-2 text-xs font-semibold text-content focus:border-primary/50 focus:outline-none"
                >
                    {tournaments.map((t) => (
                        <option key={t} value={t}>
                            {t === 'all' ? 'All Tournaments' : t}
                        </option>
                    ))}
                </select>
            </div>

            <div className="mt-8">
                {loading ? (
                    <LoadingState label="Loading matches..." />
                ) : error ? (
                    <ErrorState message={error} onRetry={() => window.location.reload()} />
                ) : filtered.length === 0 ? (
                    <EmptyState
                        title="No matching fixtures"
                        description="Try clearing your search term or switching the status filter."
                    />
                ) : (
                    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {filtered.map((m, idx) => (
                            <MatchCard key={m.matchId} match={m} index={idx} />
                        ))}
                    </div>
                )}
            </div>
        </main>
    );
}
