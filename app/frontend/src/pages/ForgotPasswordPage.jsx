import { useState } from 'react';
import { Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../components/common/Button';
import FormAlert from '../components/common/FormAlert';
import FormField from '../components/common/FormField';
import AuthLayout from '../layouts/AuthLayout';
import { authService } from '../services/authService';
import { getApiErrorMessage } from '../services/api';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [requestError, setRequestError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');
        setRequestError('');
        setSuccessMessage('');

        if (!/^\S+@\S+\.\S+$/.test(email)) {
            setError('Enter a valid email address.');
            return;
        }

        setSubmitting(true);

        try {
            const response = await authService.forgotPassword(email.trim());
            setSuccessMessage(response.message);
        } catch (requestFailure) {
            setRequestError(
                getApiErrorMessage(requestFailure, 'Unable to request a password reset.'),
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <AuthLayout
            eyebrow="Account recovery"
            title="Reset your password"
            description="Enter your account email. If it is registered, reset instructions will be sent."
            footer={
                <Link to="/login" className="font-semibold text-primary hover:underline">
                    Return to login
                </Link>
            }
        >
            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                <FormAlert>{requestError}</FormAlert>
                <FormAlert type="success">{successMessage}</FormAlert>

                <FormField
                    label="Email address"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => {
                        setEmail(event.target.value);
                        setError('');
                    }}
                    error={error}
                    required
                />

                <Button type="submit" className="w-full" size="lg" loading={submitting}>
                    {!submitting && <Mail className="h-4 w-4" aria-hidden="true" />}
                    Send reset instructions
                </Button>

                <p className="text-xs leading-5 text-muted">
                    Without SMTP configuration, development reset links are written only to
                    the backend console. They are never exposed in the public API response.
                </p>
            </form>
        </AuthLayout>
    );
}