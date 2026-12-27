import { useEffect, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { matchService } from '../services/matchService';
import { chatService } from '../services/chatService';
import { useMatchSocket } from '../hooks/useMatchSocket';
import ChatRoom from '../components/chat/ChatRoom';
import LoadingState from '../components/common/LoadingState';

export default function ChatPage() {
    const [matches, setMatches] = useState([]);
    const [matchId, setMatchId] = useState('demo');
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        matchService.list().then(setMatches).catch(() => {});
    }, []);

    useEffect(() => {
        let active = true;
        setLoading(true);
        chatService
            .getHistory(matchId, 80)
            .then((list) => {
                if (active) setMessages(list);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [matchId]);

    const { connectionState } = useMatchSocket(matchId, {
        onChat: (msg) => {
            setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        },
    });

    return (
        <main className="page-shell flex-1 py-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="section-kicker flex items-center gap-1.5">
                        <MessageSquare className="h-3.5 w-3.5" /> Stadium Banter
                    </p>
                    <h1 className="mt-1 font-display text-3xl font-extrabold text-content sm:text-4xl">
                        Live Fan Chat
                    </h1>
                </div>
                <select
                    value={matchId}
                    onChange={(e) => setMatchId(e.target.value)}
                    aria-label="Select chat match room"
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
                {loading ? (
                    <LoadingState label="Joining stadium chat room..." />
                ) : (
                    <ChatRoom
                        matchId={matchId}
                        messages={messages}
                        connectionState={connectionState}
                        heightClass="h-[520px]"
                        onMessageSent={(msg) =>
                            setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]))
                        }
                    />
                )}
            </div>
        </main>
    );
}
