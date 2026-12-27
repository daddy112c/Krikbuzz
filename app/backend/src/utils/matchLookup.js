import { Match } from '../models/Match.js';
import { AppError } from './AppError.js';

export async function findMatchOrThrow(idParam) {
    const cleanId = String(idParam || '').trim();
    if (!cleanId) {
        throw new AppError(400, 'Match id is required.', 'MATCH_ID_REQUIRED');
    }

    const match = await Match.findOne({ matchId: cleanId })
        .populate('teamA', 'name shortName badge primaryColor description logo')
        .populate('teamB', 'name shortName badge primaryColor description logo')
        .populate('battingTeam', 'name shortName badge primaryColor')
        .populate('bowlingTeam', 'name shortName badge primaryColor');

    if (!match) {
        throw new AppError(404, `Match "${cleanId}" not found.`, 'MATCH_NOT_FOUND');
    }

    return match;
}
