import { sendData } from '../../utils/response.js';
import {
    createPrediction,
    getMatchPredictions,
    getMyPredictions,
} from './prediction.service.js';

export async function createPredictionController(req, res) {
    const prediction = await createPrediction({
        matchId: req.params.id,
        userId: req.user._id,
        innings: req.body.innings,
        over: req.body.over,
        bucket: req.body.bucket,
    });

    return sendData(res, { prediction }, 201, 'Prediction submitted.');
}

export async function getMyPredictionsController(req, res) {
    const predictions = await getMyPredictions(req.params.id, req.user._id);
    return sendData(res, { predictions }, 200, 'Your predictions retrieved.');
}

export async function getMatchPredictionsController(req, res) {
    const result = await getMatchPredictions(req.params.id);
    return sendData(res, result, 200, 'Match predictions retrieved.');
}
