import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import FormAlert from '../components/common/FormAlert';
import FormField from '../components/common/FormField';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../layouts/AuthLayout';
import { getApiErrorMessage, getApiFieldErrors } from '../services/api';

const initialForm = {
    name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
};

export default function RegisterPage() {
    const { register, isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState(initialForm);
    const [errors, setErrors] = useState({});
    const [requestError, setRequestError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    if (isAuthenticated) {
        return <Navigate to="/profile" replace />;
    }

    function updateField(event) {
        const { name, value } = event.target;
        const normalizedValue = name === 'username' ? value.toLowerCase().replace(/\s+/g, '') : value;
        setForm((current) => ({ ...current, [name]: normalizedValue }));
        setErrors((current) => ({ ...current, [name]: '' }));
    }

    function validate() {
        const nextErrors = {};

        if (form.name.trim().length < 2) {
            nextErrors.name = 'Name must contain at least 2 characters.';
        }

        if (!/^[a-z0-9_]{3,30}$/.test(form.username)) {
            nextErrors.username =
                'Use 3–30 lowercase letters, numbers or underscores.';
        }

        if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
            nextErrors.email = 'Enter a valid email address.';
        }

        if (form.password.length < 8) {
            nextErrors.password = 'Password must contain at least 8 characters.';
        } else if (new TextEncoder().encode(form.password).length > 72) {
            nextErrors.password = 'Password must not exceed 72 UTF-8 bytes.';
        }

        if (form.confirmPassword !== form.password) {
            nextErrors.confirmPassword = 'Passwords do not match.';
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setRequestError('');

        if (!validate()) {
            return;
        }

        setSubmitting(true);

        try {
            await register({
                name: form.name.trim(),
                username: form.username.trim().toLowerCase(),
                email: form.email.trim().toLowerCase(),
                password: form.password,
            });
            navigate('/profile', { replace: true });
        } catch (error) {
            const fieldErrors = getApiFieldErrors(error);
            if (Object.keys(fieldErrors).length > 0) {
                setErrors((current) => ({ ...current, ...fieldErrors }));
            }
            setRequestError(getApiErrorMessage(error, 'Unable to create your account.'));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <AuthLayout
            eyebrow="Join the fan community"
            title="Create your account"
            description="Predict upcoming overs, earn entertainment points and join the conversation."
            footer={
                <>
                    Already registered?{' '}
                    <Link to="/login" className="font-semibold text-primary hover:underline">
                        Log in
                    </Link>
                </>
            }
        >
            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                <FormAlert>{requestError}</FormAlert>

                <FormField
                    label="Full name"
                    name="name"
                    autoComplete="name"
                    value={form.name}
                    onChange={updateField}
                    error={errors.name}
                    required
                />

                <FormField
                    label="Username"
                    name="username"
                    autoComplete="username"
                    value={form.username}
                    onChange={updateField}
                    error={errors.username}
                    hint="Lowercase letters, numbers and underscores only."
                    required
                />

                <FormField
                    label="Email address"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={updateField}
                    error={errors.email}
                    required
                />

                <FormField
                    label="Password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    value={form.password}
                    onChange={updateField}
                    error={errors.password}
                    hint="At least 8 characters."
                    required
                />

                <FormField
                    label="Confirm password"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={updateField}
                    error={errors.confirmPassword}
                    required
                />

                <Button type="submit" className="w-full" size="lg" loading={submitting}>
                    {!submitting && <UserPlus className="h-4 w-4" aria-hidden="true" />}
                    Create account
                </Button>

                <p className="text-xs leading-5 text-muted">
                    Predictions are free fan-engagement features. No deposits, wagers or
                    withdrawals are involved.
                </p>
            </form>
        </AuthLayout>
    );
}