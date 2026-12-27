import { AppError } from '../../utils/AppError.js';
import { buildMatchFacts } from '../matches/match.service.js';
import { answerMatchQuestion } from './aiService.js';

export async function askMatchController(req, res) {
    const question = String(req.body?.question || '').trim();
    if (!question) {
        throw new AppError(400, 'Please enter a question about the match.', 'QUESTION_REQUIRED');
    }

    const facts = await buildMatchFacts(req.params.id);
    const result = await answerMatchQuestion(question, facts);

    return res.status(200).json({
        success: true,
        message: 'Answer generated.',
        answer: result.answer,
        provider: result.provider,
        grounded: result.grounded,
        data: result,
    });
}
