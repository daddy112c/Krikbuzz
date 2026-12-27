# Krikbuzz Live API Reference

Base URL (local): `http://localhost:5000/api`

All authenticated routes require `Authorization: Bearer <jwt>`.

## Health
- `GET /api/health` — Returns `{ success, status: "ok" | "degraded", data: { services: { mongodb, redis } } }`.

## Auth
- `POST /api/auth/signup` `{ name, username, email, password }` → `201` `{ token, user, data: { token, user } }` (always creates `fan` role).
- `POST /api/auth/login` `{ email, password }` → `200` `{ token, user, data: { token, user } }`.
- `GET /api/auth/me` (auth) → Current user profile.
- `POST /api/auth/logout` (auth) → Revokes active session.
- `POST /api/auth/forgot-password` `{ email }` → Sends reset instructions.
- `POST /api/auth/reset-password` `{ token, password }` → Resets password.

## Matches
- `GET /api/matches?status=&tournament=&search=` → `{ matches: [...] }`.
- `GET /api/matches/:id` → Full match detail, scoreboard, playing XI, AI summaries, result.
- `GET /api/matches/:id/scoreboard` → Live scoreboard snapshot, batters at crease, current bowler, `thisOver`, `upcomingPredictionOver`, `lastSeq`.
- `GET /api/matches/:id/balls?since=<seq>&limit=<n>` → `{ balls: [...] }` strictly after `seq`, sorted ascending.
- `GET /api/matches/:id/commentary?limit=<n>&beforeSeq=<seq>` → Ball-by-ball feed with AI commentary.
- `GET /api/matches/:id/scorecard` → Full batting, bowling, extras, and fall of wickets per innings.
- `GET /api/matches/:id/statistics` → Over-by-over progression, boundary counts, AI innings summaries.
- `POST /api/matches/:id/simulate` (**admin only**) `{ action: "step"|"pause"|"resume"|"reset", count, batterRuns, extraType, isWicket, wicketType }`.

## Predictions
- `POST /api/matches/:id/predictions` (auth) `{ innings, over, bucket }` where `bucket` is `"0-5"`, `"6-10"`, or `"11+"`.
  - Locked once over starts (`409`).
  - Unique per user/match/innings/over (`409` on duplicate).
  - Scored automatically when over finishes: `10` exact, `3` adjacent, `0` non-adjacent.
- `GET /api/matches/:id/predictions/me` (auth) → Current user's predictions for the match.
- `GET /api/matches/:id/predictions` → Recent match predictions + pending bucket distribution.

## Leaderboard
- `GET /api/matches/:id/leaderboard` → Match-specific leaderboard (`rank`, `points`, `correctPredictions`, `accuracy`).
- `GET /api/leaderboard?period=global|weekly|monthly` → Global/weekly/monthly standings.

## Fan Chat & Moderation
- `GET /api/matches/:id/chat?limit=<n>` → Approved chat history.
- `POST /api/matches/:id/chat` (auth) `{ text }` → Rate-limited `5 messages / 10 seconds` (`429`), moderated (`422` on abuse).
- `POST /api/matches/:id/chat/:messageId/report` (auth) `{ reason }` → Flag message for admin review.
- `POST /api/matches/:id/chat/block` (auth) `{ userId }` → Hide messages from blocked user.

## AI — Ask the Match
- `POST /api/matches/:id/ask` `{ question }` → `{ answer, provider, grounded: true }`.
  - Every numeric claim is verified against stored MongoDB facts; out-of-scope or unsupported queries return `"I don't have enough match data to answer that accurately."`.

## Admin (role: `admin` required server-side)
- `GET /api/admin/dashboard` → KPIs, MongoDB/Redis status, simulator status, moderation queue, audit logs.
- `GET /api/admin/users` → User directory.
- `GET /api/admin/matches` → All matches.
- `POST /api/admin/matches` → Create match.
- `PATCH /api/admin/matches/:id` → Update match status/venue/result.
- `POST /api/admin/matches/:id/simulate` → Simulator controls.
- `PATCH /api/admin/chat/:messageId` `{ action: "approve"|"remove" }` → Resolve moderation queue items.
