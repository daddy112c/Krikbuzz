import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Lock, Sparkles, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';
import { predictionService } from '../../services/predictionService';
import { useToast } from '../../context/ToastContext';
import Badge from '../common/Badge';
import { cn } from '../../utils/cn';

const BUCKETS = [
    { value: '0-5', label: '0–5 Runs', desc: 'Tight over / wicket chance' },
    { value: '6-10', label: '6–10 Runs', desc: 'Balanced run flow' },
    { value: '11+', label: '11+ Runs', desc: 'Big hitting over' },
];

export default function PredictionCard({ matchId, upcomingOver, myPredictions = [], onSubmitted }) {
    const { isAuthenticated } = useAuth();
    const { pushToast } = useToast();
    const [selected, setSelected] = useState('6-10');
    const [submitting, setSubmitting] = useState(false);

    const existingForOver = upcomingOver
        ? myPredictions.find(
              (p) => p.innings === upcomingOver.innings && p.over === upcomingOver.over,
          )
        : null;

    const handleSubmit = async () => {
        if (!upcomingOver || submitting) return;
        setSubmitting(true);
        try {
            const pred = await predictionService.submit(matchId, {
                innings: upcomingOver.innings,
                over: upcomingOver.over,
                bucket: selected,
            });
            pushToast({
                title: 'Prediction locked!',
                message: `Predicted ${pred.bucket} runs for Over ${pred.over} (Innings ${pred.innings}).`,
                variant: 'success',
            });
            onSubmitted?.(pred);
        } catch (error) {
            pushToast({
                title: 'Prediction unavailable',
                message: getApiErrorMessage(error, 'Could not submit prediction.'),
                variant: 'warning',
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-card/95 to-surface/85 p-5 shadow-panel">
            <div className="flex items-start justify-between gap-2">
                <div>
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-lime">
                        <Target className="h-3.5 w-3.5" /> Over Prediction
                    </p>
                    <h3 className="mt-1 font-display text-lg font-extrabold text-content">
                        {upcomingOver
                            ? `Predict Innings ${upcomingOver.innings} · Over ${upcomingOver.over}`
                            : 'Over predictions paused'}
                    </h3>
                </div>
                <Badge variant={existingForOver ? 'live' : upcomingOver ? 'lime' : 'neutral'}>
                    {existingForOver ? 'Submitted' : upcomingOver ? 'Open' : 'Locked'}
                </Badge>
            </div>

            <p className="mt-1.5 text-xs text-muted">
                Points-only fan game: <strong className="text-primary">10 pts</strong> exact bucket ·{' '}
                <strong className="text-content">3 pts</strong> adjacent bucket. Locks when the over begins.
            </p>

            {existingForOver ? (
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-primary/35 bg-primary/10 p-4">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
                    <div className="text-sm">
                        <p className="font-bold text-content">
                            Your pick: <span className="text-lime">{existingForOver.bucket} runs</span>
                        </p>
                        <p className="text-xs text-muted">
                            {existingForOver.status === 'scored'
                                ? `Actual: ${existingForOver.actualBucket} · Earned +${existingForOver.points} pts`
                                : 'Waiting for the over to complete for live scoring.'}
                        </p>
                    </div>
                </div>
            ) : !upcomingOver ? (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs text-muted">
                    <Lock className="h-4 w-4" />
                    No upcoming over open right now. Check back as the next innings or match begins.
                </div>
            ) : (
                <>
                    <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                        {BUCKETS.map((bucket) => {
                            const active = selected === bucket.value;
                            return (
                                <motion.button
                                    key={bucket.value}
                                    type="button"
                                    whileTap={{ scale: 0.97 }}
                                    onClick={() => setSelected(bucket.value)}
                                    className={cn(
                                        'rounded-xl border p-3.5 text-left transition-all',
                                        active
                                            ? 'border-lime/60 bg-lime/15 text-content shadow-[0_0_20px_rgba(184,243,74,0.14)]'
                                            : 'border-white/10 bg-white/[0.03] text-muted hover:border-white/25 hover:text-content',
                                    )}
                                >
                                    <p className="font-display text-base font-extrabold">{bucket.label}</p>
                                    <p className="mt-0.5 text-[11px] opacity-80">{bucket.desc}</p>
                                </motion.button>
                            );
                        })}
                    </div>

                    {isAuthenticated ? (
                        <button
                            type="button"
                            disabled={submitting}
                            onClick={handleSubmit}
                            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-lime px-4 py-3 text-sm font-extrabold text-canvas transition-opacity hover:opacity-95 disabled:opacity-60"
                        >
                            <Sparkles className="h-4 w-4" />
                            {submitting ? 'Submitting...' : `Lock ${selected} Runs Prediction`}
                        </button>
                    ) : (
                        <Link
                            to="/login"
                            className="mt-4 inline-flex w-full items-center justify-center rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-bold text-primary hover:bg-primary/20"
                        >
                            Log in to submit your free prediction
                        </Link>
                    )}
                </>
            )}
        </div>
    );
}
