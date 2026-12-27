const BLOCKED_PATTERNS = [
    /\b(fuck|shit|bitch|bastard|asshole|dickhead|motherfucker|cunt|whore|slut)\b/i,
    /\b(idiot|moron|stupid\s+fool|trash\s+player|go\s+die|kill\s+yourself|kys)\b/i,
    /\b(nigger|faggot|retard|chutiya|madarchod|behenchod|bhosdike|harami|gaandu)\b/i,
    /\b(rape|terrorist|bomb\s+threat|shoot\s+you|murder\s+you)\b/i,
    /(https?:\/\/[^\s]+\.(ru|tk|ml|xyz)\/)/i,
];

const SPAM_PATTERNS = [
    /(.)\1{9,}/i,
    /\b(buy\s+crypto|free\s+money|guaranteed\s+win|whatsapp\s+\+?\d{8,}|telegram\s+@)\b/i,
];

/**
 * Fast, deterministic moderation guard that ALWAYS runs even if AI provider is down.
 * Returns { allowed, status, reason }.
 */
export function deterministicModerate(text = '') {
    const cleaned = String(text || '').trim();
    if (!cleaned) {
        return {
            allowed: false,
            status: 'removed',
            reason: 'Message cannot be empty.',
        };
    }

    for (const pattern of BLOCKED_PATTERNS) {
        if (pattern.test(cleaned)) {
            return {
                allowed: false,
                status: 'removed',
                reason: 'Message contains abusive, hateful, or threatening language.',
            };
        }
    }

    for (const pattern of SPAM_PATTERNS) {
        if (pattern.test(cleaned)) {
            return {
                allowed: false,
                status: 'removed',
                reason: 'Message was flagged as spam or promotional abuse.',
            };
        }
    }

    return {
        allowed: true,
        status: 'approved',
        reason: '',
    };
}
