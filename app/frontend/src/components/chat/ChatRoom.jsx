import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Flag, Send, ShieldAlert, UserX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { chatService } from '../../services/chatService';

export default function ChatRoom({ matchId, messages = [], onMessageSent, connectionState = 'live', heightClass = 'h-[400px]' }) {
    const { isAuthenticated, user } = useAuth();
    const { pushToast } = useToast();
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages.length]);

    const handleSend = async (e) => {
        e.preventDefault();
        const trimmed = text.trim();
        if (!trimmed || sending) return;
        setSending(true);
        setError('');
        try {
            const msg = await chatService.sendMessage(matchId, trimmed);
            setText('');
            onMessageSent?.(msg);
        } catch (err) {
            const status = err?.response?.status;
            const msg = getApiErrorMessage(err, 'Unable to send message.');
            if (status === 422) {
                setError(`Blocked by AI Moderation: ${msg}`);
            } else if (status === 429) {
                setError('Slow down! Rate limit is 5 messages per 10 seconds.');
            } else {
                setError(msg);
            }
        } finally {
            setSending(false);
        }
    };

    const handleReport = async (messageId) => {
        try {
            await chatService.reportMessage(matchId, messageId, 'Flagged by fan');
            pushToast({ title: 'Reported', message: 'Message sent to admin moderation queue.', variant: 'info' });
        } catch (err) {
            pushToast({ title: 'Report failed', message: getApiErrorMessage(err), variant: 'danger' });
        }
    };

    const handleBlock = async (userId, username) => {
        try {
            await chatService.blockUser(matchId, userId);
            pushToast({ title: 'User blocked', message: `Messages from ${username} are now hidden.`, variant: 'info' });
        } catch (err) {
            pushToast({ title: 'Block failed', message: getApiErrorMessage(err), variant: 'danger' });
        }
    };

    return (
        <div className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-card/80 shadow-panel">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
                <div>
                    <h3 className="font-display text-sm font-bold text-content">Fan Chat</h3>
                    <p className="text-[11px] text-muted">AI moderated · 5 msgs / 10s</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary animate-live-pulse" />
                    {connectionState === 'live' ? 'Live' : 'Syncing'}
                </span>
            </div>

            <div className={`${heightClass} overflow-y-auto space-y-2.5 p-4`}>
                {messages.length === 0 ? (
                    <div className="grid h-full place-items-center text-center text-sm text-muted">
                        No messages yet. Kick off the stadium banter!
                    </div>
                ) : (
                    <AnimatePresence initial={false}>
                        {messages.map((msg) => {
                            const isMine = user && String(msg.userId) === String(user.id || user._id);
                            return (
                                <motion.div
                                    key={msg.id}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="group flex items-start gap-2.5 rounded-xl border border-white/[0.05] bg-surface/70 p-2.5"
                                >
                                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-primary/30 bg-primary/10 font-display text-[10px] font-extrabold text-primary">
                                        {msg.avatar || msg.username?.slice(0, 2).toUpperCase()}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-xs font-bold text-content">
                                                {msg.username} {isMine && <span className="text-lime">(you)</span>}
                                            </span>
                                            <span className="shrink-0 text-[10px] text-muted">
                                                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                        <p className="mt-0.5 break-words text-sm text-content/90">{msg.text}</p>
                                    </div>
                                    {isAuthenticated && !isMine && (
                                        <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                            <button
                                                type="button"
                                                onClick={() => handleReport(msg.id)}
                                                title="Report message"
                                                aria-label="Report message"
                                                className="rounded-lg p-1 text-muted hover:bg-warning/15 hover:text-warning"
                                            >
                                                <Flag className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleBlock(msg.userId, msg.username)}
                                                title="Block user"
                                                aria-label="Block user"
                                                className="rounded-lg p-1 text-muted hover:bg-danger/15 hover:text-danger"
                                            >
                                                <UserX className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    )}
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                )}
                <div ref={bottomRef} />
            </div>

            <div className="border-t border-white/[0.07] p-3">
                {error && (
                    <div className="mb-2 flex items-start gap-2 rounded-xl border border-danger/35 bg-danger/10 px-3 py-2 text-xs text-danger" role="alert">
                        {error.includes('Moderation') ? (
                            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        ) : (
                            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>{error}</span>
                    </div>
                )}

                {isAuthenticated ? (
                    <form onSubmit={handleSend} className="flex gap-2">
                        <input
                            type="text"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            maxLength={500}
                            placeholder="Share your reaction..."
                            aria-label="Chat message"
                            className="flex-1 rounded-xl border border-white/10 bg-canvas/80 px-3.5 py-2.5 text-sm text-content placeholder:text-muted/70 focus:border-primary/50 focus:outline-none"
                        />
                        <button
                            type="submit"
                            disabled={sending || !text.trim()}
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-canvas transition-opacity hover:opacity-90 disabled:opacity-50"
                            aria-label="Send message"
                        >
                            <Send className="h-4 w-4" />
                        </button>
                    </form>
                ) : (
                    <Link
                        to="/login"
                        className="block rounded-xl border border-primary/35 bg-primary/10 px-4 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-primary hover:bg-primary/20"
                    >
                        Log in to join fan chat
                    </Link>
                )}
            </div>
        </div>
    );
}
