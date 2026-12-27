import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { connectDatabase, disconnectDatabase } from '../database/connectDatabase.js';
import { AdminAuditLog } from '../models/AdminAuditLog.js';
import { AuthSession } from '../models/AuthSession.js';
import { User } from '../models/User.js';
import { hashPassword } from '../modules/auth/auth.service.js';

function validateConfiguration() {
    if (!env.admin.email || !env.admin.password) {
        throw new Error(
            'ADMIN_EMAIL and ADMIN_PASSWORD are required. Set them temporarily in apps/backend/.env.',
        );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.admin.email)) {
        throw new Error('ADMIN_EMAIL must be a valid email address.');
    }

    if (
        env.admin.password.length < 12 ||
        Buffer.byteLength(env.admin.password, 'utf8') > 72
    ) {
        throw new Error(
            'ADMIN_PASSWORD must contain at least 12 characters and at most 72 UTF-8 bytes.',
        );
    }

    if (!/^[a-z0-9_]{3,30}$/.test(env.admin.username)) {
        throw new Error(
            'ADMIN_USERNAME must contain 3–30 lowercase letters, numbers or underscores.',
        );
    }
}

async function provisionAdmin() {
    validateConfiguration();
    await connectDatabase();

    const email = env.admin.email.toLowerCase();
    const username = env.admin.username.toLowerCase();

    const [emailUser, usernameUser] = await Promise.all([
        User.findOne({ email }).select('+passwordHash'),
        User.findOne({ username }),
    ]);

    if (usernameUser && !usernameUser._id.equals(emailUser?._id)) {
        throw new Error('ADMIN_USERNAME belongs to a different account.');
    }

    let user = emailUser;
    let action = 'admin.created';

    if (!user) {
        user = new User({
            name: env.admin.name,
            username,
            email,
            passwordHash: await hashPassword(env.admin.password),
            role: 'fan',
        });
        user.role = 'admin';
    } else {
        if (
            user.role !== 'admin' &&
            env.admin.promoteExisting !== 'YES_PROMOTE_THIS_ACCOUNT'
        ) {
            throw new Error(
                'This email belongs to an existing fan account. Promotion was refused. ' +
                'Set ADMIN_PROMOTE_EXISTING=YES_PROMOTE_THIS_ACCOUNT only after verifying account ownership.',
            );
        }

        if (user.role !== 'admin') {
            user.role = 'admin';
            action = 'admin.promoted';
        } else {
            action = 'admin.credentials_rotated';
        }

        user.name = env.admin.name;
        user.username = username;
        user.passwordHash = await hashPassword(env.admin.password);
    }

    // Mongoose marks role immutable after document creation; use a controlled
    // collection update for the explicitly authorized provisioning operation.
    await User.collection.updateOne(
        { _id: user._id },
        {
            $set: {
                name: user.name,
                username: user.username,
                email: user.email,
                passwordHash: user.passwordHash,
                role: 'admin',
                updatedAt: new Date(),
            },
            $setOnInsert: {
                totalPoints: 0,
                correctPredictions: 0,
                scoredPredictions: 0,
                avatar: '',
                createdAt: new Date(),
            },
        },
        { upsert: true },
    );

    const provisionedUser = await User.findOne({ email });

    if (!provisionedUser || provisionedUser.role !== 'admin') {
        throw new Error('Admin provisioning could not be verified.');
    }

    await AuthSession.updateMany(
        { userId: provisionedUser._id, revokedAt: null },
        { $set: { revokedAt: new Date() } },
    );

    await AdminAuditLog.create({
        adminId: provisionedUser._id,
        action,
        targetType: 'user',
        targetId: provisionedUser._id.toString(),
        metadata: {
            provisionedBy: 'secure-cli-script',
        },
    });

    logger.info('Admin account provisioned successfully.', {
        email: provisionedUser.email,
        username: provisionedUser.username,
        action,
    });
}

provisionAdmin()
    .catch((error) => {
        logger.error('Admin provisioning failed.', {
            message: error.message,
        });
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) {
            await disconnectDatabase();
        }
    });