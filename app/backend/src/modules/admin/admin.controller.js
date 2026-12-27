import { sendData } from '../../utils/response.js';
import {
    createAdminMatch,
    getDashboardOverview,
    listAdminMatches,
    listAdminUsers,
    moderateMessageAction,
    updateAdminMatch,
} from './admin.service.js';
import { simulateMatchController } from '../matches/match.controller.js';

export async function getDashboardController(req, res) {
    const overview = await getDashboardOverview();
    return sendData(res, overview, 200, 'Admin dashboard retrieved.');
}

export async function listUsersController(req, res) {
    const users = await listAdminUsers();
    return sendData(res, { users }, 200, 'Users retrieved.');
}

export async function listMatchesController(req, res) {
    const matches = await listAdminMatches();
    return sendData(res, { matches }, 200, 'Admin matches retrieved.');
}

export async function createMatchController(req, res) {
    const match = await createAdminMatch(req.body, req.user._id);
    return sendData(res, { match }, 201, 'Match created.');
}

export async function updateMatchController(req, res) {
    const match = await updateAdminMatch(req.params.id, req.body, req.user._id);
    return sendData(res, { match }, 200, 'Match updated.');
}

export async function moderateChatController(req, res) {
    const message = await moderateMessageAction(
        req.params.messageId,
        req.body.action === 'approve' ? 'approve' : 'remove',
        req.user._id,
    );
    return sendData(res, { message }, 200, 'Moderation action applied.');
}

export { simulateMatchController };
