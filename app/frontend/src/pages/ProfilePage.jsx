import { useEffect, useState } from 'react';
import {
    Award,
    CheckCircle2,
    Edit3,
    Save,
    Target,
    Trophy,
    UserRound,
} from 'lucide-react';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import FormAlert from '../components/common/FormAlert';
import FormField from '../components/common/FormField';
import LoadingState from '../components/common/LoadingState';
import PageContainer from '../components/layouts/PageContainer';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';
import { userService } from '../services/userService';

export default function ProfilePage() {
    const { user, setUser } = useAuth();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');
    const [success, setSuccess] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [form, setForm] = useState({
        name: user?.name || '',
        username: user?.username || '',
        avatar: user?.avatar || '',
    });

    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        async function loadProfile() {
            setLoading(true);
            setLoadError('');

            try {
                const data = await userService.getProfile(controller.signal);

                if (active) {
                    setProfile(data);
                    setForm({
                        name: data.user.name,
                        username: data.user.username,
                        avatar: data.user.avatar,
                    });
                    setUser(data.user);
                }
            } catch (error) {
                if (active && error?.code !== 'ERR_CANCELED') {
                    setLoadError(getApiErrorMessage(error, 'Unable to load your profile.'));
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadProfile();

        return () => {
            active = false;
            controller.abort();
        };
    }, [reloadKey, setUser]);

    async function saveProfile(event) {
        event.preventDefault();
        setSaveError('');
        setSuccess('');

        if (form.name.trim().length < 2) {
            setSaveError('Name must contain at least 2 characters.');
            return;
        }

        if (!/^[a-z0-9_]{3,30}$/.test(form.username)) {
            setSaveError('Username must use 3–30 lowercase letters, numbers or underscores.');
            return;
        }

        setSaving(true);

        try {
            const updatedUser = await userService.updateProfile({
                name: form.name.trim(),
                username: form.username,
                avatar: form.avatar.trim(),
            });

            setUser(updatedUser);
            setProfile((current) => ({ ...current, user: updatedUser }));
            setEditing(false);
            setSuccess('Profile updated successfully.');
        } catch (error) {
            setSaveError(getApiErrorMessage(error, 'Unable to update your profile.'));
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return (
            <PageContainer>
                <LoadingState label="Loading your profile" />
            </PageContainer>
        );
    }

    if (loadError || !profile) {
        return (
            <PageContainer>
                <ErrorState
                    message={loadError || 'Profile data is unavailable.'}
                    onRetry={() => setReloadKey((value) => value + 1)}
                />
            </PageContainer>
        );
    }

    const currentUser = profile.user;
    const rank = profile.rank ?? null;
    const predictions = profile.predictionHistory || [];
    const initials = currentUser.name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

    return (
        <PageContainer>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="section-kicker">Your Krikbuzz account</p>
                    <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight">
                        Fan profile
                    </h1>
                </div>
                <Badge variant={currentUser.role === 'admin' ? 'lime' : 'neutral'}>
                    {currentUser.role}
                </Badge>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-[.85fr_1.15fr]">
                {/* Left Profile Card */}
                <Card className="p-6 space-y-6">
                    <div className="flex items-center gap-4">
                        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-primary/40 bg-primary/15 font-display text-xl font-extrabold text-primary">
                            {currentUser.avatar?.length <= 3 && currentUser.avatar ? currentUser.avatar : initials}
                        </div>
                        <div className="min-w-0">
                            <h2 className="truncate font-display text-xl font-extrabold text-content">
                                {currentUser.name}
                            </h2>
                            <p className="truncate text-sm text-primary">@{currentUser.username}</p>
                            <p className="truncate text-xs text-muted">{currentUser.email}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 border-y border-white/[0.07] py-4 text-center">
                        <div>
                            <Trophy className="mx-auto h-4 w-4 text-lime" />
                            <p className="mt-1 stat-number font-display text-xl font-extrabold text-content">
                                {currentUser.totalPoints ?? 0}
                            </p>
                            <p className="text-[10px] uppercase tracking-wider text-muted">Points</p>
                        </div>
                        <div>
                            <Target className="mx-auto h-4 w-4 text-primary" />
                            <p className="mt-1 stat-number font-display text-xl font-extrabold text-content">
                                {currentUser.correctPredictions ?? 0}
                            </p>
                            <p className="text-[10px] uppercase tracking-wider text-muted">Exact</p>
                        </div>
                        <div>
                            <Award className="mx-auto h-4 w-4 text-warning" />
                            <p className="mt-1 stat-number font-display text-xl font-extrabold text-content">
                                {rank ? `#${rank}` : '—'}
                            </p>
                            <p className="text-[10px] uppercase tracking-wider text-muted">Rank</p>
                        </div>
                    </div>

                    {success && <FormAlert type="success">{success}</FormAlert>}
                    {saveError && <FormAlert type="error">{saveError}</FormAlert>}

                    {editing ? (
                        <form onSubmit={saveProfile} className="space-y-4">
                            <FormField
                                id="profile-name"
                                label="Full name"
                                value={form.name}
                                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                                required
                            />
                            <FormField
                                id="profile-username"
                                label="Username"
                                value={form.username}
                                onChange={(e) =>
                                    setForm((f) => ({
                                        ...f,
                                        username: e.target.value.toLowerCase().replace(/\s+/g, ''),
                                    }))
                                }
                                required
                            />
                            <FormField
                                id="profile-avatar"
                                label="Avatar initials or URL"
                                value={form.avatar}
                                onChange={(e) => setForm((f) => ({ ...f, avatar: e.target.value }))}
                            />
                            <div className="flex gap-2">
                                <Button type="submit" loading={saving} className="flex-1">
                                    <Save className="h-4 w-4" />
                                    Save changes
                                </Button>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => {
                                        setEditing(false);
                                        setSaveError('');
                                    }}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    ) : (
                        <Button variant="secondary" className="w-full" onClick={() => setEditing(true)}>
                            <Edit3 className="h-4 w-4" />
                            Edit profile
                        </Button>
                    )}
                </Card>

                {/* Right Prediction History Card */}
                <Card className="p-6">
                    <div className="flex items-center justify-between gap-3">
                        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-content">
                            <UserRound className="h-5 w-5 text-primary" />
                            Prediction history
                        </h2>
                        <Badge variant="neutral">{predictions.length} entries</Badge>
                    </div>

                    <div className="mt-5">
                        {predictions.length === 0 ? (
                            <EmptyState
                                title="No predictions yet"
                                description="Head to any live match or the Predictions page to lock in your first over bucket."
                            />
                        ) : (
                            <div className="space-y-2.5">
                                {predictions.map((p) => (
                                    <div
                                        key={p._id || p.id}
                                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-surface/70 px-4 py-3 text-sm"
                                    >
                                        <div>
                                            <p className="font-semibold text-content">
                                                {p.matchId} · Inn {p.innings}, Over {p.over}
                                            </p>
                                            <p className="text-xs text-muted">
                                                Pick: <strong className="text-lime">{p.bucket}</strong>
                                                {p.actualBucket ? ` · Actual: ${p.actualBucket}` : ''}
                                            </p>
                                        </div>
                                        <Badge variant={p.status === 'scored' ? (p.points > 0 ? 'live' : 'neutral') : 'warning'}>
                                            {p.status === 'scored' ? (
                                                <>
                                                    <CheckCircle2 className="h-3 w-3" />+{p.points} pts
                                                </>
                                            ) : (
                                                p.status
                                            )}
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </Card>
            </div>
        </PageContainer>
    );
}
