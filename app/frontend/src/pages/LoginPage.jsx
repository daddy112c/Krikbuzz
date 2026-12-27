import { useState } from 'react';
import { LogIn } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import FormAlert from '../components/common/FormAlert';
import FormField from '../components/common/FormField';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage, getApiFieldErrors } from '../services/api';

export default function LoginPage() {
    const { login, isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [form, setForm] = useState({ email: '', password: '' });
    const [errors, setErrors] = useState({});
    const [requestError, setRequestError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    if (isAuthenticated) {
        return <Navigate to="/profile" replace />;
    }

    function updateField(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: '' }));
    }

    function validate() {
        const nextErrors = {};

        if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
            nextErrors.email = 'Enter a valid email address.';
        }

        if (!form.password) {
            nextErrors.password = 'Enter your password.';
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
            const loggedInUser = await login({
                email: form.email.trim().toLowerCase(),
                password: form.password,
            });

            const from = location.state?.from;
            const destination = from?.pathname
                ? `${from.pathname}${from.search || ''}${from.hash || ''}`
                : loggedInUser?.role === 'admin'
                    ? '/admin'
                    : '/profile';
            navigate(destination, { replace: true });
        } catch (error) {
            const fieldErrors = getApiFieldErrors(error);
            if (Object.keys(fieldErrors).length > 0) {
                setErrors((current) => ({ ...current, ...fieldErrors }));
            }
            setRequestError(getApiErrorMessage(error, 'Unable to log in.'));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <AuthLayout
            eyebrow="Welcome back"
            title="Log in to Krikbuzz"
            description="Access your predictions, points, profile and match conversations."
            footer={
                <>
                    New to Krikbuzz?{' '}
                    <Link to="/register" className="font-semibold text-primary hover:underline">
                        Create an account
                    </Link>
                </>
            }
        >
            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                <FormAlert>{requestError}</FormAlert>

                <FormField
                    label="Email address"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={updateField}
                    error={errors.email}
                    placeholder="you@example.com"
                    required
                />

                <FormField
                    label="Password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    value={form.password}
                    onChange={updateField}
                    error={errors.password}
                    required
                />

                <div className="flex justify-end">
                    <Link
                        to="/forgot-password"
                        className="text-sm font-medium text-primary hover:underline"
                    >
                        Forgot password?
                    </Link>
                </div>

                <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    loading={submitting}
                >
                    {!submitting && <LogIn className="h-4 w-4" aria-hidden="true" />}
                    Log in
                </Button>
            </form>
        </AuthLayout>
    );
}