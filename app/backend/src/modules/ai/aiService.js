import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { deterministicModerate } from '../chat/chatModeration.js';
import { formatOvers, calculateRunRate, calculateEconomy, calculateStrikeRate } from '../cricket/scoringEngine.js';

const UNAVAILABLE_MESSAGE = "I don't have enough match data to answer that accurately.";

function hasAiKey() {
    return Boolean(env.aiApiKey && env.aiApiKey.trim().length > 8);
}

/**
 * Calls configured LLM provider (Gemini, Groq, OpenRouter, or OpenAI-compatible).
 * Always bounded by AI_TIMEOUT_MS and returns null on any error so callers fall back safely.
 */
async function callLlm(systemPrompt, userPrompt, { maxTokens = 180, temperature = 0.2 } = {}) {
    if (!hasAiKey()) {
        return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.aiTimeoutMs);
    const provider = (env.aiProvider || 'gemini').toLowerCase();

    try {
        if (provider === 'gemini') {
            const model = env.aiModel || 'gemini-2.0-flash';
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.aiApiKey)}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: controller.signal,
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: systemPrompt }] },
                    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
                    generationConfig: {
                        temperature,
                        maxOutputTokens: maxTokens,
                    },
                }),
            });

            if (!response.ok) return null;
            const json = await response.json();
            const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
            return text ? { text, provider: 'gemini' } : null;
        }

        // Groq / OpenRouter / OpenAI-compatible
        const endpoint =
            provider === 'groq'
                ? 'https://api.groq.com/openai/v1/chat/completions'
                : provider === 'openrouter'
                    ? 'https://openrouter.ai/api/v1/chat/completions'
                    : 'https://api.openai.com/v1/chat/completions';

        const model =
            env.aiModel ||
            (provider === 'groq'
                ? 'llama-3.1-8b-instant'
                : provider === 'openrouter'
                    ? 'meta-llama/llama-3.1-8b-instruct:free'
                    : 'gpt-4o-mini');

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${env.aiApiKey}`,
            },
            signal: controller.signal,
            body: JSON.stringify({
                model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                temperature,
                max_tokens: maxTokens,
            }),
        });

        if (!response.ok) return null;
        const json = await response.json();
        const text = json?.choices?.[0]?.message?.content?.trim();
        return text ? { text, provider } : null;
    } catch (error) {
        logger.warn('AI provider request failed; using deterministic fallback.', {
            provider,
            message: error.message,
        });
        return null;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Deterministic one-line commentary strictly derived from delivery facts.
 */
export function buildFallbackCommentary(ball) {
    const overLabel = `${ball.over}.${ball.ball}`;
    const batter = ball.batsmanName || 'the batter';
    const bowler = ball.bowlerName || 'the bowler';

    if (ball.isWicket) {
        const dismissal = (ball.wicketType || 'out').replace(/-/g, ' ');
        return `${overLabel} — WICKET! ${bowler} removes ${batter} (${dismissal}) with the score on ${ball.totalRunsAfter}/${ball.wicketsAfter}.`;
    }
    if (ball.extraType === 'wide') {
        return `${overLabel} — Wide from ${bowler}, ${ball.extras} extra run${ball.extras === 1 ? '' : 's'} added to take the total to ${ball.totalRunsAfter}/${ball.wicketsAfter}.`;
    }
    if (ball.extraType === 'no-ball') {
        return `${overLabel} — No-ball from ${bowler}! Free hit coming up; ${ball.totalRuns} total run${ball.totalRuns === 1 ? '' : 's'} on the delivery.`;
    }
    if (ball.extraType === 'bye') {
        return `${overLabel} — ${ball.extras} bye${ball.extras === 1 ? '' : 's'} sneaked off ${bowler}'s delivery; score moves to ${ball.totalRunsAfter}/${ball.wicketsAfter}.`;
    }
    if (ball.extraType === 'leg-bye') {
        return `${overLabel} — ${ball.extras} leg bye${ball.extras === 1 ? '' : 's'} off the pads against ${bowler}; ${ball.totalRunsAfter}/${ball.wicketsAfter}.`;
    }
    if (ball.batterRuns === 6) {
        return `${overLabel} — SIX! ${batter} launches ${bowler} cleanly over the ropes! Score climbs to ${ball.totalRunsAfter}/${ball.wicketsAfter}.`;
    }
    if (ball.batterRuns === 4) {
        return `${overLabel} — FOUR! Crisp stroke from ${batter} off ${bowler}, racing away to the boundary. ${ball.totalRunsAfter}/${ball.wicketsAfter}.`;
    }
    if (ball.batterRuns === 3) {
        return `${overLabel} — Great running! ${batter} pushes ${bowler} into the gap for 3 runs. ${ball.totalRunsAfter}/${ball.wicketsAfter}.`;
    }
    if (ball.batterRuns === 2) {
        return `${overLabel} — ${batter} works ${bowler} nicely for a couple of runs. ${ball.totalRunsAfter}/${ball.wicketsAfter}.`;
    }
    if (ball.batterRuns === 1) {
        return `${overLabel} — ${batter} rotates the strike with a tidy single off ${bowler}. ${ball.totalRunsAfter}/${ball.wicketsAfter}.`;
    }
    return `${overLabel} — Dot ball. Tight line from ${bowler}, ${batter} defends with no run.`;
}

/**
 * Generates one concise, grounded line of commentary from ball facts only.
 */
export async function generateBallCommentary(ballFacts) {
    const fallbackText = buildFallbackCommentary(ballFacts);
    if (!hasAiKey()) {
        return { text: fallbackText, provider: 'fallback', status: 'fallback' };
    }

    const systemPrompt =
        'You are a concise cricket commentator. Write EXACTLY ONE lively sentence of commentary using ONLY the JSON ball facts provided. Never invent shots, fielding positions not implied, stats, future events, wickets, or boundaries. Do not output quotes or markdown.';

    const llmResult = await callLlm(systemPrompt, JSON.stringify(ballFacts), {
        maxTokens: 70,
        temperature: 0.4,
    });

    if (!llmResult?.text) {
        return { text: fallbackText, provider: 'fallback', status: 'fallback' };
    }

    const cleaned = llmResult.text.replace(/\s+/g, ' ').replace(/^["']|["']$/g, '').trim();
    if (!verifyGroundedNumbers(cleaned, ballFacts)) {
        return { text: fallbackText, provider: 'fallback', status: 'fallback' };
    }

    return {
        text: cleaned.slice(0, 400),
        provider: llmResult.provider,
        status: 'generated',
    };
}

/**
 * Extracts all numeric values from a text and verifies each appears in the allowed facts object.
 * Stops the LLM from inventing ANY cricket statistic.
 */
export function verifyGroundedNumbers(answerText, factsObject) {
    const allowedNumbers = new Set();
    const factsJson = JSON.stringify(factsObject);
    const factMatches = factsJson.match(/\d+(?:\.\d+)?/g) || [];
    for (const token of factMatches) {
        allowedNumbers.add(token);
        allowedNumbers.add(String(Number(token)));
    }
    // Small universal cricket words like "1", "2", "3", "4", "6", "10" shouldn't falsely trigger only if present
    const answerMatches = String(answerText).match(/\d+(?:\.\d+)?/g) || [];
    for (const num of answerMatches) {
        if (!allowedNumbers.has(num) && !allowedNumbers.has(String(Number(num)))) {
            return false;
        }
    }
    return true;
}

const OUT_OF_SCOPE_PATTERNS = [
    /\b(weather|rain\s+forecast|temperature|humidity|wind\s+speed)\b/i,
    /\b(ticket\s+price|tickets|parking|broadcast\s+channel|tv\s+channel|umpire|referee)\b/i,
    /\b(salary|net\s+worth|wife|girlfriend|age|birthday|height|jersey\s+number)\b/i,
    /\b(who\s+will\s+win|predict\s+the\s+winner|betting|odds|dream11|fantasy\s+team)\b/i,
    /\b(world\s+cup\s+20\d\d|ipl\s+20\d\d|virat\s+kohli|ms\s+dhoni|rohit\s+sharma|babar\s+azam)\b/i,
    /\b(toss|pitch\s+report|stadium\s+capacity|crowd\s+attendance)\b/i,
];

/**
 * Builds deterministic answer directly from stored MongoDB match facts.
 */
export function answerFromFactsDeterministically(question = '', facts = {}) {
    const q = String(question || '').toLowerCase().trim();

    if (!q) {
        return UNAVAILABLE_MESSAGE;
    }

    if (OUT_OF_SCOPE_PATTERNS.some((pattern) => pattern.test(q))) {
        return UNAVAILABLE_MESSAGE;
    }

    const batting = facts.batting || [];
    const bowling = facts.bowling || [];
    const currentInnings = facts.currentInnings;
    const recentBalls = facts.recentBalls || [];

    if (!currentInnings && batting.length === 0 && recentBalls.length === 0) {
        return UNAVAILABLE_MESSAGE;
    }

    // Top scorer
    if (/top\s*scorer|highest\s*scorer|most\s*runs|leading\s*run|best\s*bat/.test(q)) {
        const sorted = [...batting].filter((b) => b.balls > 0 || b.runs > 0).sort((a, b) => b.runs - a.runs || a.balls - b.balls);
        if (!sorted.length) return UNAVAILABLE_MESSAGE;
        const top = sorted[0];
        return `${top.name} (${top.team}) is the top scorer with ${top.runs} runs off ${top.balls} balls (${top.fours} fours, ${top.sixes} sixes, SR ${top.strikeRate}).`;
    }

    // Most wickets / best bowler
    if (/most\s*wicket|top\s*wicket|best\s*bowl|leading\s*wicket|highest\s*wicket/.test(q)) {
        const sorted = [...bowling].filter((b) => b.legalBalls > 0 || b.wickets > 0).sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded);
        if (!sorted.length) return UNAVAILABLE_MESSAGE;
        const top = sorted[0];
        return `${top.name} (${top.team}) leads the bowling with ${top.wickets} wicket${top.wickets === 1 ? '' : 's'} for ${top.runsConceded} runs in ${top.overs} overs (economy ${top.economy}).`;
    }

    // Current run rate / required run rate
    if (/run\s*rate|crr|rrr|required\s*rate/.test(q)) {
        if (!currentInnings) return UNAVAILABLE_MESSAGE;
        let response = `The current run rate for ${currentInnings.battingTeam} is ${currentInnings.runRate} (${currentInnings.totalRuns}/${currentInnings.wickets} in ${currentInnings.overs} overs).`;
        if (currentInnings.requiredRunRate !== null && currentInnings.target) {
            response += ` Target is ${currentInnings.target}; required run rate is ${currentInnings.requiredRunRate}.`;
        }
        return response;
    }

    // Wickets fallen
    if (/how\s*many\s*wicket|wickets?\s*fallen|wickets?\s*lost|wickets?\s*down/.test(q)) {
        if (!currentInnings) return UNAVAILABLE_MESSAGE;
        return `${currentInnings.battingTeam} have lost ${currentInnings.wickets} wicket${currentInnings.wickets === 1 ? '' : 's'} in innings ${currentInnings.inningsNumber} (${currentInnings.totalRuns}/${currentInnings.wickets} in ${currentInnings.overs} overs).`;
    }

    // Extras
    if (/extra|wide|no.?ball|leg.?bye|\bbye/.test(q)) {
        if (!currentInnings?.extras) return UNAVAILABLE_MESSAGE;
        const ex = currentInnings.extras;
        return `Extras in the current innings total ${ex.total} (wides: ${ex.wides}, no-balls: ${ex.noBalls}, byes: ${ex.byes}, leg-byes: ${ex.legByes}).`;
    }

    // Last over
    if (/last\s*over|previous\s*over|recent\s*over|this\s*over/.test(q)) {
        if (!recentBalls.length) return UNAVAILABLE_MESSAGE;
        const latestOver = recentBalls[0].over;
        const overBalls = recentBalls.filter((b) => b.over === latestOver).sort((a, b) => a.seq - b.seq);
        const overRuns = overBalls.reduce((sum, b) => sum + b.totalRuns, 0);
        const overWickets = overBalls.filter((b) => b.isWicket).length;
        const seqText = overBalls.map((b) => b.outcome).join(', ');
        return `Over ${latestOver + 1} (${overBalls.length} deliveries recorded) produced ${overRuns} run${overRuns === 1 ? '' : 's'} and ${overWickets} wicket${overWickets === 1 ? '' : 's'}: ${seqText}.`;
    }

    // Boundaries (fours / sixes)
    if (/six|four|boundar/.test(q)) {
        const totalFours = batting.reduce((sum, b) => sum + b.fours, 0);
        const totalSixes = batting.reduce((sum, b) => sum + b.sixes, 0);
        return `So far in this match, batters have hit ${totalFours} four${totalFours === 1 ? '' : 's'} and ${totalSixes} six${totalSixes === 1 ? '' : 'es'}.`;
    }

    // Specific named batter/bowler
    const matchedBatter = batting.find((b) =>
        q.includes(b.name.toLowerCase()) ||
        (b.name.toLowerCase().split(' ').some((part) => part.length > 3 && q.includes(part))),
    );
    if (matchedBatter) {
        const bowlerCounter = bowling.find((bw) => bw.name === matchedBatter.name);
        let msg = `${matchedBatter.name} has scored ${matchedBatter.runs} runs off ${matchedBatter.balls} balls (${matchedBatter.fours} fours, ${matchedBatter.sixes} sixes, SR ${matchedBatter.strikeRate})${matchedBatter.isOut ? ` — ${matchedBatter.dismissal}` : ' (not out)'}.`;
        if (bowlerCounter && bowlerCounter.legalBalls > 0) {
            msg += ` With the ball: ${bowlerCounter.wickets}/${bowlerCounter.runsConceded} in ${bowlerCounter.overs} overs (econ ${bowlerCounter.economy}).`;
        }
        return msg;
    }

    // Current batter
    if (/current\s*bat|striker|at\s*the\s*crease/.test(q)) {
        const striker = batting.find((b) => b.isStriker && !b.isOut);
        if (striker) {
            return `Current striker ${striker.name} is on ${striker.runs} off ${striker.balls} balls (${striker.fours} fours, ${striker.sixes} sixes, SR ${striker.strikeRate}).`;
        }
        return UNAVAILABLE_MESSAGE;
    }

    // Summary / score / status
    if (/summar|score|status|how\s*is\s*the\s*match|what.*happening|target|result/.test(q)) {
        if (!currentInnings) return UNAVAILABLE_MESSAGE;
        let summary = `${facts.match?.teamA} vs ${facts.match?.teamB} (${facts.match?.status}): ${currentInnings.battingTeam} are ${currentInnings.totalRuns}/${currentInnings.wickets} in ${currentInnings.overs} overs (CRR ${currentInnings.runRate}).`;
        if (currentInnings.target) {
            summary += ` Target is ${currentInnings.target}${currentInnings.requiredRunRate !== null ? ` (RRR ${currentInnings.requiredRunRate})` : ''}.`;
        }
        if (facts.match?.result) {
            summary += ` Result: ${facts.match.result}.`;
        }
        return summary;
    }

    // If question asks about something not matched, safely refuse instead of guessing.
    return UNAVAILABLE_MESSAGE;
}

/**
 * Grounded "Ask the Match" answering pipeline:
 * 1. Check out-of-scope rules and compute deterministic facts from MongoDB.
 * 2. Compute verified deterministic answer first.
 * 3. If LLM is configured and question is answerable, refine wording using ONLY facts JSON.
 * 4. Verify every single number in LLM output exists in facts JSON; otherwise fall back safely.
 */
export async function answerMatchQuestion(question, facts) {
    const cleanQuestion = String(question || '').trim().slice(0, 300);
    if (!cleanQuestion) {
        return { answer: UNAVAILABLE_MESSAGE, provider: 'fallback', grounded: true };
    }

    const deterministic = answerFromFactsDeterministically(cleanQuestion, facts);
    if (deterministic === UNAVAILABLE_MESSAGE || !hasAiKey()) {
        return {
            answer: deterministic,
            provider: 'deterministic-facts',
            grounded: true,
        };
    }

    const systemPrompt =
        `You are Krikbuzz Live's grounded cricket assistant. Answer the user's question in 1-3 crisp sentences using ONLY the JSON match facts provided. ` +
        `NEVER invent any number, player, stat, or event. If the facts do not contain the answer, respond EXACTLY with: "${UNAVAILABLE_MESSAGE}"`;

    const llmResult = await callLlm(
        systemPrompt,
        `FACTS:\n${JSON.stringify(facts)}\n\nQUESTION: ${cleanQuestion}`,
        { maxTokens: 160, temperature: 0.1 },
    );

    if (!llmResult?.text) {
        return { answer: deterministic, provider: 'deterministic-facts', grounded: true };
    }

    const cleaned = llmResult.text.trim();
    if (!verifyGroundedNumbers(cleaned, facts)) {
        logger.warn('Blocked ungrounded LLM number in Ask the Match response.');
        return { answer: deterministic, provider: 'deterministic-verified-fallback', grounded: true };
    }

    return { answer: cleaned, provider: llmResult.provider, grounded: true };
}

/**
 * Moderates chat text using deterministic blocklist first, then optional LLM check.
 */
export async function moderateChatMessage(text) {
    const det = deterministicModerate(text);
    if (!det.allowed) {
        return det;
    }

    if (!hasAiKey()) {
        return det;
    }

    const llmResult = await callLlm(
        'You are a strict cricket fan-chat moderator. Reply ONLY with JSON: {"allowed":true} or {"allowed":false,"reason":"short reason"}. Block harassment, hate speech, slurs, threats, severe profanity, or spam. Allow normal cricket banter and excitement.',
        String(text).slice(0, 500),
        { maxTokens: 60, temperature: 0 },
    );

    if (!llmResult?.text) {
        return det;
    }

    try {
        const match = llmResult.text.match(/\{[\s\S]*\}/);
        if (!match) return det;
        const parsed = JSON.parse(match[0]);
        if (parsed.allowed === false) {
            return {
                allowed: false,
                status: 'removed',
                reason: parsed.reason || 'Message violates community guidelines.',
            };
        }
    } catch {
        // Keep deterministic approval result if LLM JSON cannot be parsed.
    }

    return det;
}

/**
 * Generates an innings summary with exactly 3 highlights grounded strictly in stored stats.
 */
export async function generateInningsSummary(facts) {
    const topBat = [...(facts.batting || [])].sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0];
    const topBowl = [...(facts.bowling || [])].sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)[0];
    const fours = (facts.batting || []).reduce((sum, b) => sum + b.fours, 0);
    const sixes = (facts.batting || []).reduce((sum, b) => sum + b.sixes, 0);

    const fallbackHighlights = [
        topBat
            ? `${topBat.name} topped the batting with ${topBat.runs} runs off ${topBat.balls} balls (SR ${topBat.strikeRate}).`
            : `${facts.battingTeam} posted ${facts.totalRuns}/${facts.wickets} in ${facts.overs} overs.`,
        topBowl
            ? `${topBowl.name} led the attack with ${topBowl.wickets}/${topBowl.runsConceded} in ${topBowl.overs} overs (economy ${topBowl.economy}).`
            : `${facts.wickets} wickets fell across the innings.`,
        `Boundary count reached ${fours} fours and ${sixes} sixes at a run rate of ${facts.runRate}.`,
    ];

    const fallbackSummary = `${facts.battingTeam} finished innings ${facts.inningsNumber} on ${facts.totalRuns}/${facts.wickets} in ${facts.overs} overs (run rate ${facts.runRate}, extras ${facts.extras?.total ?? 0}).`;

    if (!hasAiKey()) {
        return {
            summary: fallbackSummary,
            highlights: fallbackHighlights,
            provider: 'fallback',
        };
    }

    const llmResult = await callLlm(
        'Summarize this completed cricket innings in JSON ONLY: {"summary":"1 sentence","highlights":["highlight 1","highlight 2","highlight 3"]}. Use ONLY numbers present in the JSON facts.',
        JSON.stringify(facts),
        { maxTokens: 200, temperature: 0.2 },
    );

    if (!llmResult?.text) {
        return { summary: fallbackSummary, highlights: fallbackHighlights, provider: 'fallback' };
    }

    try {
        const match = llmResult.text.match(/\{[\s\S]*\}/);
        if (!match) throw new Error('No JSON');
        const parsed = JSON.parse(match[0]);
        if (
            typeof parsed.summary === 'string' &&
            Array.isArray(parsed.highlights) &&
            parsed.highlights.length === 3 &&
            verifyGroundedNumbers(`${parsed.summary} ${parsed.highlights.join(' ')}`, facts)
        ) {
            return {
                summary: parsed.summary,
                highlights: parsed.highlights.map(String),
                provider: llmResult.provider,
            };
        }
    } catch {
        // Fallback below.
    }

    return { summary: fallbackSummary, highlights: fallbackHighlights, provider: 'fallback' };
}

export { UNAVAILABLE_MESSAGE, formatOvers, calculateRunRate, calculateEconomy, calculateStrikeRate };
