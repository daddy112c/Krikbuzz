import { motion } from 'framer-motion';
import { Crown, Medal } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function Podium({ leaders = [] }) {
    const top3 = leaders.slice(0, 3);
    if (top3.length === 0) return null;

    // Visual order: #2, #1, #3
    const ordered = [
        top3[1] ? { ...top3[1], place: 2 } : null,
        top3[0] ? { ...top3[0], place: 1 } : null,
        top3[2] ? { ...top3[2], place: 3 } : null,
    ].filter(Boolean);

    return (
        <div className="grid grid-cols-3 items-end gap-3 sm:gap-5">
            {ordered.map((entry) => {
                const isFirst = entry.place === 1;
                const isSecond = entry.place === 2;
                return (
                    <motion.div
                        key={entry.userId}
                        initial={{ opacity: 0, y: 28 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: 0.45,
                            delay: isFirst ? 0.08 : isSecond ? 0.16 : 0.24,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className={cn(
                            'relative flex flex-col items-center rounded-2xl border p-4 text-center sm:p-5',
                            isFirst
                                ? 'min-h-[210px] border-lime/45 bg-gradient-to-b from-lime/15 via-card/90 to-surface shadow-[0_0_40px_rgba(184,243,74,0.12)]'
                                : isSecond
                                    ? 'min-h-[178px] border-primary/35 bg-gradient-to-b from-primary/10 via-card/85 to-surface'
                                    : 'min-h-[160px] border-warning/35 bg-gradient-to-b from-warning/10 via-card/85 to-surface',
                        )}
                    >
                        <div className="mb-2">
                            {isFirst ? (
                                <Crown className="h-6 w-6 text-lime" />
                            ) : (
                                <Medal
                                    className={cn(
                                        'h-5 w-5',
                                        isSecond ? 'text-primary' : 'text-warning',
                                    )}
                                />
                            )}
                        </div>
                        <span
                            className={cn(
                                'grid h-12 w-12 place-items-center rounded-full border font-display text-sm font-extrabold sm:h-14 sm:w-14',
                                isFirst
                                    ? 'border-lime/60 bg-lime/20 text-lime'
                                    : isSecond
                                        ? 'border-primary/50 bg-primary/15 text-primary'
                                        : 'border-warning/50 bg-warning/15 text-warning',
                            )}
                        >
                            {entry.avatar || entry.name?.slice(0, 2).toUpperCase()}
                        </span>
                        <p className="mt-2.5 w-full truncate font-display text-xs font-extrabold text-content sm:text-sm">
                            {entry.username || entry.name}
                        </p>
                        <p className="mt-1 stat-number font-display text-xl font-extrabold text-lime sm:text-2xl">
                            {entry.points ?? entry.totalPoints ?? 0}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                            Rank #{entry.place} · {entry.accuracy ?? 0}% acc
                        </p>
                    </motion.div>
                );
            })}
        </div>
    );
}
