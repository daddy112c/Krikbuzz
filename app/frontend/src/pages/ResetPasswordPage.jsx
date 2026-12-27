import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import Button from '../components/common/Button';
import FormAlert from '../components/common/FormAlert';
import FormField from '../components/common/FormField';
import AuthLayout from '../layouts/AuthLayout';
import { getApiErrorMessage } from '../services/api';
import { authService } from '../services/authService';

export default function ResetPasswordPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token') || '';
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [errors, setErrors] = useState({});
    const [requestError, setRequestError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        setRequestError('');
        setSuccessMessage('');

        const nextErrors = {};

        if (password.length < 8) {
            nextErrors.password = 'Password must contain at least 8 characters.';
        } else if (new TextEncoder().encode(password).length > 72) {
            nextErrors.password = 'Password must not exceed 72 UTF-8 bytes.';
        }

        if (password !== confirmPassword) {
            nextErrors.confirmPassword = 'Passwords do not match.';
        }

        setErrors(nextErrors);

        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        setSubmitting(true);

        try {
            const response = await authService.resetPassword(token, password);
            setSuccessMessage(response.message);
            setPassword('');
            setConfirmPassword('');
        } catch (error) {
            setRequestError(getApiErrorMessage(error, 'Unable to reset your password.'));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <AuthLayout
            eyebrow="Choose a new password"
            title="Secure your account"
            description="Your reset link can be used once. Existing sessions are revoked after a successful reset."
            footer={
                <Link to="/login" className="font-semibold text-primary hover:underline">
                    Return to login
                </Link>
            }
        >
            {!token ? (
                <FormAlert>
                    This reset link does not contain a token. Request a new password reset
                    from the <Link to="/forgot-password" className="underline">recovery page</Link>.
                </FormAlert>
            ) : (
                <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                    <FormAlert>{requestError}</FormAlert>
                    <FormAlert type="success">{successMessage}</FormAlert>

                    <FormField
                        label="New password"
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        error={errors.password}
                        required
                    />

                    <FormField
                        label="Confirm new password"
                        name="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        error={errors.confirmPassword}
                        required
                    />

                    <Button
                        type="submit"
                        className="w-full"
                        size="lg"
                        loading={submitting}
                        disabled={Boolean(successMessage)}
                    >
                        {!submitting && <KeyRound className="h-4 w-4" aria-hidden="true" />}
                        Change password
                    </Button>
                </form>
            )}
        </AuthLayout>
    );
}