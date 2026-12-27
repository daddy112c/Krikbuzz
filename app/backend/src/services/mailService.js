import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

let transporter;

function getTransporter() {
    if (!env.smtp.host) {
        return null;
    }

    if (!transporter) {
        transporter = nodemailer.createTransport({
            host: env.smtp.host,
            port: env.smtp.port,
            secure: env.smtp.secure,
            ...(env.smtp.user
                ? {
                    auth: {
                        user: env.smtp.user,
                        pass: env.smtp.password,
                    },
                }
                : {}),
        });
    }

    return transporter;
}

function escapeHtml(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

export async function sendPasswordResetEmail({
    to,
    name,
    resetUrl,
    expiresInMinutes,
}) {
    const mailTransporter = getTransporter();

    if (!mailTransporter) {
        if (env.isProduction) {
            logger.warn('SMTP is not configured; password reset email was not delivered.');
        }

        return false;
    }

    await mailTransporter.sendMail({
        from: env.smtp.from,
        to,
        subject: 'Reset your Krikbuzz Live password',
        text: [
            `Hello ${name},`,
            '',
            'Use the link below to reset your Krikbuzz Live password:',
            resetUrl,
            '',
            `This link expires in ${expiresInMinutes} minutes and can be used once.`,
            'If you did not request this, you can ignore this email.',
        ].join('\n'),
        html: `
      <div style="font-family:Arial,sans-serif;line-height:1.6;color:#172033">
        <h2>Reset your Krikbuzz Live password</h2>
        <p>Hello ${escapeHtml(name)},</p>
        <p>Use the button below to choose a new password.</p>
        <p>
          <a href="${escapeHtml(resetUrl)}"
             style="display:inline-block;padding:12px 20px;background:#16C784;color:#04130d;text-decoration:none;border-radius:8px;font-weight:bold">
            Reset password
          </a>
        </p>
        <p>This link expires in ${expiresInMinutes} minutes and can be used once.</p>
        <p>If you did not request this, you can ignore this email.</p>
      </div>
    `,
    });

    return true;
}