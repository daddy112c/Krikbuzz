import { sendData } from '../../utils/response.js';
import { getOwnProfile, updateOwnProfile } from './user.service.js';

export async function getProfileController(req, res) {
    const profile = await getOwnProfile(req.user._id);
    return sendData(res, profile, 200, 'Profile retrieved successfully.');
}

export async function updateProfileController(req, res) {
    const user = await updateOwnProfile(req.user._id, req.body);
    return sendData(res, { user }, 200, 'Profile updated successfully.');
}