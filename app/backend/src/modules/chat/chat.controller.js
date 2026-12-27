import { sendData } from '../../utils/response.js';
import {
    blockUser,
    getChatHistory,
    postChatMessage,
    reportChatMessage,
} from './chat.service.js';

export async function getChatHistoryController(req, res) {
    const messages = await getChatHistory(req.params.id, {
        limit: req.query.limit,
        viewerId: req.user?._id,
    });
    return sendData(res, { messages }, 200, 'Chat history retrieved.');
}

export async function postChatMessageController(req, res) {
    const message = await postChatMessage({
        matchId: req.params.id,
        user: req.user,
        text: req.body.text,
    });
    return sendData(res, { message }, 201, 'Message sent.');
}

export async function reportChatMessageController(req, res) {
    const report = await reportChatMessage({
        messageId: req.params.messageId,
        reporterId: req.user._id,
        reason: req.body.reason,
    });
    return sendData(res, { report }, 201, 'Message reported for review.');
}

export async function blockUserController(req, res) {
    const result = await blockUser({
        blockerId: req.user._id,
        blockedUserId: req.body.userId,
    });
    return sendData(res, result, 200, 'User blocked.');
}
