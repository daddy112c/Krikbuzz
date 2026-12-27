import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Bot, Mic, MicOff, Send, ShieldCheck, Sparkles, User } from 'lucide-react';
import { aiService } from '../../services/aiService';
import { getApiErrorMessage } from '../../services/api';
import { SUGGESTED_QUESTIONS } from '../../data/demoData';
import { cn } from '../../utils/cn';

export default function AskMatchChat({ matchId, compact = false }) {
    const [messages, setMessages] = useState([
        {
            id: 'welcome',
            role: 'assistant',
            text: 'Ask anything about the stored match stats — top scorer, run rate, wickets, extras, or last over. Every number is grounded directly in MongoDB.',
            provider: 'grounded',
        },
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [listening, setListening] = useState(false);
    const recognitionRef = useRef(null);
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages.length, loading]);

    const askQuestion = async (rawQuestion) => {
        const question = String(rawQuestion || '').trim();
        if (!question || loading) return;

        setInput('');
        setMessages((prev) => [
            ...prev,
            { id: `u_${Date.now()}`, role: 'user', text: question },
        ]);
        setLoading(true);
        try {
            const res = await aiService.askMatch(matchId, question);
            setMessages((prev) => [
                ...prev,
                {
                    id: `a_${Date.now()}`,
                    role: 'assistant',
                    text: res.answer,
                    provider: res.provider,
                    grounded: res.grounded,
                },
            ]);
        } catch (err) {
            setMessages((prev) => [
                ...prev,
                {
                    id: `e_${Date.now()}`,
                    role: 'assistant',
                    text: getApiErrorMessage(err, 'Could not answer right now. Please try again.'),
                    provider: 'error',
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const toggleVoice = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            setMessages((prev) => [
                ...prev,
                {
                    id: `v_${Date.now()}`,
                    role: 'assistant',
                    text: 'Voice input is not supported in this browser. Try Chrome or Edge, or type your question below.',
                    provider: 'voice-info',
                },
            ]);
            return;
        }

        if (listening && recognitionRef.current) {
            recognitionRef.current.stop();
            setListening(false);
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = 'en-IN';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognition.onresult = (event) => {
            const transcript = event.results?.[0]?.[0]?.transcript || '';
            if (transcript) askQuestion(transcript);
        };
        recognition.onerror = () => setListening(false);
        recognition.onend = () => setListening(false);
        recognitionRef.current = recognition;
        setListening(true);
        recognition.start();
    };

    return (
        <div className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-card/95 to-surface/85 shadow-panel">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 place-items-center rounded-xl border border-lime/35 bg-lime/15 text-lime">
                        <Bot className="h-4 w-4" />
                    </span>
                    <div>
                        <h3 className="font-display text-sm font-extrabold text-content">Ask the Match AI</h3>
                        <p className="flex items-center gap-1 text-[11px] text-primary">
                            <ShieldCheck className="h-3 w-3" /> Grounded in stored stats · No hallucinated numbers
                        </p>
                    </div>
                </div>
            </div>

            {/* Suggested Chips */}
            <div className="flex flex-wrap gap-1.5 border-b border-white/[0.06] px-4 py-3">
                {(compact ? SUGGESTED_QUESTIONS.slice(0, 4) : SUGGESTED_QUESTIONS).map((q) => (
                    <button
                        key={q}
                        type="button"
                        onClick={() => askQuestion(q)}
                        className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-muted transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
                    >
                        {q}
                    </button>
                ))}
            </div>

            {/* Messages */}
            <div className={cn('overflow-y-auto space-y-3 p-4', compact ? 'h-[300px]' : 'h-[420px]')}>
                {messages.map((m) => (
                    <motion.div
                        key={m.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn('flex gap-2.5', m.role === 'user' ? 'justify-end' : 'justify-start')}
                    >
                        {m.role === 'assistant' && (
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-lime/30 bg-lime/10 text-lime">
                                <Sparkles className="h-3.5 w-3.5" />
                            </span>
                        )}
                        <div
                            className={cn(
                                'max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
                                m.role === 'user'
                                    ? 'bg-primary text-canvas font-medium'
                                    : 'border border-white/[0.08] bg-surface/90 text-content',
                            )}
                        >
                            <p>{m.text}</p>
                            {m.role === 'assistant' && m.provider && (
                                <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                                    Source: {m.provider}
                                </p>
                            )}
                        </div>
                        {m.role === 'user' && (
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-content">
                                <User className="h-3.5 w-3.5" />
                            </span>
                        )}
                    </motion.div>
                ))}
                {loading && (
                    <div className="flex items-center gap-2 text-xs text-muted">
                        <Sparkles className="h-4 w-4 animate-pulse text-lime" />
                        Verifying match facts...
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {/* Input + Voice */}
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    askQuestion(input);
                }}
                className="flex items-center gap-2 border-t border-white/[0.07] p-3"
            >
                <button
                    type="button"
                    onClick={toggleVoice}
                    title={listening ? 'Stop listening' : 'Ask by voice'}
                    aria-label={listening ? 'Stop voice input' : 'Start voice input'}
                    className={cn(
                        'grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition-all',
                        listening
                            ? 'border-danger bg-danger/20 text-danger animate-pulse'
                            : 'border-white/10 bg-white/[0.04] text-muted hover:border-lime/40 hover:text-lime',
                    )}
                >
                    {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={listening ? 'Listening... speak your question' : 'Ask about runs, wickets, run rate...'}
                    aria-label="Ask the match question"
                    className="flex-1 rounded-xl border border-white/10 bg-canvas/80 px-3.5 py-2.5 text-sm text-content placeholder:text-muted/70 focus:border-primary/50 focus:outline-none"
                />
                <button
                    type="submit"
                    disabled={loading || !input.trim()}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-lime px-4 text-xs font-extrabold uppercase tracking-wider text-canvas disabled:opacity-50"
                >
                    <Send className="h-3.5 w-3.5" />
                    Ask
                </button>
            </form>
        </div>
    );
}
