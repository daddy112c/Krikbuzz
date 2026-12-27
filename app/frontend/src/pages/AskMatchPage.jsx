import { useEffect, useState } from 'react';
import { Bot } from 'lucide-react';
import { matchService } from '../services/matchService';
import AskMatchChat from '../components/ai/AskMatchChat';

export default function AskMatchPage() {
    const [matches, setMatches] = useState([]);
    const [matchId, setMatchId] = useState('demo');

    useEffect(() => {
        matchService.list().then(setMatches).catch(() => {});
    }, []);

    return (
        <main className="page-shell flex-1 py-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="section-kicker flex items-center gap-1.5">
                        <Bot className="h-3.5 w-3.5" /> Grounded AI Assistant
                    </p>
                    <h1 className="mt-1 font-display text-3xl font-extrabold text-content sm:text-4xl">
                        Ask the Match
                    </h1>
                    <p className="mt-1 text-sm text-muted">
                        Ask by typing or using the microphone. Answers are strictly grounded in MongoDB match facts.
                    </p>
                </div>
                <select
                    value={matchId}
                    onChange={(e) => setMatchId(e.target.value)}
                    aria-label="Select match to ask about"
                    className="rounded-xl border border-white/10 bg-card px-4 py-2.5 text-sm font-semibold text-content"
                >
                    {matches.length > 0 ? (
                        matches.map((m) => (
                            <option key={m.matchId} value={m.matchId}>
                                {m.teamA?.shortName} vs {m.teamB?.shortName} ({m.matchId})
                            </option>
                        ))
                    ) : (
                        <option value="demo">Live Demo Match (demo)</option>
                    )}
                </select>
            </div>

            <div className="mt-6">
                <AskMatchChat matchId={matchId} />
            </div>
        </main>
    );
}
