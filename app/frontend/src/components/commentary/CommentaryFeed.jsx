import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn';
import EmptyState from '../common/EmptyState';

function pillStyle(item) {
    const ball = item.ball || item;
    if (ball?.isWicket) return 'bg-danger/20 border-danger/50 text-danger';
    if (ball?.batterRuns === 6) return 'bg-lime/20 border-lime/50 text-lime';
    if (ball?.batterRuns === 4) return 'bg-primary/20 border-primary/50 text-primary';
    if (ball?.extraType && ball.extraType !== 'none') return 'bg-warning/15 border-warning/40 text-warning';
    return 'bg-white/[0.06] border-white/10 text-content';
}

export default function CommentaryFeed({ items = [], compact = false }) {
    if (!items.length) {
        return (
            <EmptyState
                title="Waiting for commentary"
                description="Live ball-by-ball updates and AI commentary appear automatically as each delivery is bowled."
            />
        );
    }

    const display = compact ? items.slice(0, 10) : items;

    return (
        <div className="space-y-2.5" role="feed" aria-label="Ball by ball commentary">
            <AnimatePresence initial={false}>
                {display.map((entry) => {
                    const ball = entry.ball || {};
                    return (
                        <motion.article
                            key={entry.seq || entry.id}
                            layout
                            initial={{ opacity: 0, y: -12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.26 }}
                            className={cn(
                                'flex gap-3 rounded-2xl border border-white/[0.07] bg-card/75 p-3.5 transition-colors hover:border-white/[0.14]',
                                ball.isWicket && 'border-danger/35 bg-danger/[0.06]',
                                ball.batterRuns === 6 && 'border-lime/30 bg-lime/[0.04]',
                            )}
                        >
                            <div className="flex w-12 shrink-0 flex-col items-center gap-1.5">
                                <span
                                    className={cn(
                                        'grid h-9 w-9 place-items-center rounded-full border stat-number font-display text-xs font-extrabold',
                                        pillStyle(entry),
                                    )}
                                >
                                    {ball.outcome ?? '•'}
                                </span>
                                <span className="stat-number text-[10px] font-bold text-muted">
                                    {ball.label || `#${entry.seq}`}
                                </span>
                            </div>

                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted">
                                    <span className="font-semibold text-content/90">
                                        {ball.bowlerName ? `${ball.bowlerName} to ${ball.batsmanName}` : `Delivery #${entry.seq}`}
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-primary/80">
                                        <Sparkles className="h-3 w-3" />
                                        {entry.provider && entry.provider !== 'fallback' ? entry.provider : 'AI Live'}
                                    </span>
                                </div>
                                <p className="mt-1 text-sm leading-relaxed text-content/90">
                                    {entry.text || 'Generating AI commentary...'}
                                </p>
                            </div>
                        </motion.article>
                    );
                })}
            </AnimatePresence>
        </div>
    );
}
