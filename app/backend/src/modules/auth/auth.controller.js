import { presentUser } from '../../utils/userPresenter.js';
import { sendData } from '../../utils/response.js';
import {
    login,
    logout,
    requestPasswordReset,
    resetPassword,
    signup,
} from './auth.service.js';

export async function signupController(req, res) {
    const result = await signup(req.body, req);
    res.set('Cache-Control', 'no-store');
    return res.status(201).json({
        success: true,
        message: 'Account created successfully.',
        token: result.token,
        user: result.user,
        data: result,
    });
}

export async function loginController(req, res) {
    const result = await login(req.body, req);
    res.set('Cache-Control', 'no-store');
    return res.status(200).json({
        success: true,
        message: 'Logged in successfully.',
        token: result.token,
        user: result.user,
        data: result,
    });
}

export async function meController(req, res) {
    res.set('Cache-Control', 'no-store');

    return sendData(
        res,
        { user: presentUser(req.user) },
        200,
        'Authenticated user retrieved.',
    );
}

export async function logoutController(req, res) {
    await logout(req.auth.session);
    res.set('Cache-Control', 'no-store');
    return sendData(res, { loggedOut: true }, 200, 'Logged out successfully.');
}

export async function forgotPasswordController(req, res) {
    await requestPasswordReset(req.body.email, req);

    return sendData(
        res,
        { accepted: true },
        202,
        'If an account exists for that email, password reset instructions will be sent.',
    );
}

export async function resetPasswordController(req, res) {
    await resetPassword(req.body.token, req.body.password);

    return sendData(
        res,
        { passwordChanged: true },
        200,
        'Password changed successfully. Please log in again.',
    );
}