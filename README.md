# Krikbuzz Live — Real-Time Cricket Match Centre

Premium, mobile-first, animated cricket platform built with **React (`.jsx`) + Vite + Tailwind CSS + Framer Motion**, **Node.js + Express (`.js` ESM)**, **MongoDB + Mongoose**, **Socket.IO**, and **Redis Pub/Sub**.

## Features
- **Always-Live Demo Simulator (`demo`)**: Generates deliveries every 3 seconds with monotonic `seq`, transitions innings, summarizes innings with 3 highlights, and loops indefinitely.
- **Correct Cricket Scoring Engine**: Legal deliveries only for overs & run rate, wides/no-balls/byes/leg-byes, wickets, strike rotation, batter/bowler scorecards, fall of wickets.
- **Lossless Realtime Replay**: Socket.IO match rooms buffer live balls while replaying missed `seq > lastSeq` from MongoDB, deduplicating and guaranteeing ordered delivery.
- **Over Predictions & Live Leaderboard**: Predict `0-5`, `6-10`, or `11+` before each over locks; `10 pts` exact, `3 pts` adjacent; DB-level duplicate prevention; podium + Global/Weekly/Monthly/Match leaderboards.
- **Moderated Fan Chat**: Realtime chat with `5 msgs / 10s` rate limit (HTTP 429) and deterministic + optional LLM moderation blocking abuse (HTTP 422), plus report & block tools.
- **Grounded AI Features**: Async one-line commentary per ball (never blocks live feed), **Ask the Match** with deterministic fact extraction + numeric hallucination verifier + safe refusal, and AI innings summaries.
- **Bonus Features**: PWA manifest & service worker with offline cached scorecard, Browser Notification API alerts for wickets, and Voice "Ask the Match" (Web Speech API).
- **Security & Admin Control**: bcrypt password hashing, JWT session revocation, server-side `fan`/`admin` RBAC, admin dashboard, simulator controls, moderation queue, and audit logs.

## Project Structure
```text
app/
  backend/    # Express + Mongoose + Socket.IO + Redis + AI + Simulator
  frontend/   # React JSX + Vite + Tailwind CSS + Framer Motion + PWA
docs/         # API.md, DATABASE.md, DEPLOYMENT.md, PROGRESS.md, ARCHITECTURE.md
skills/       # krikbuzz-frontend-design/SKILL.md
docker-compose.yml
```

## Quick Start (Windows PowerShell)

### 1. Prerequisites
- Node.js 20+
- MongoDB running locally at `mongodb://127.0.0.1:27017/krikbuzz_live` (or Atlas URI)
- Redis *(optional for single-instance dev — automatic in-memory fallback)*

### 2. Configure Environment
Copy `.env.example` to `app/backend/.env` and set `JWT_SECRET` (32+ chars). Optional:
```env
AI_PROVIDER=gemini
AI_API_KEY=your_key_here
ADMIN_EMAIL=admin@krikbuzz.local
ADMIN_PASSWORD=ChangeMeStrong!123
```

### 3. Install & Run
```powershell
npm install
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000/api/health`
- Live Demo Match: `http://localhost:5173/matches/demo`

### 4. Tests & Build
```powershell
# Backend unit tests (scoring engine, AI grounding, moderation)
npm test -w @krikbuzz/backend

# Frontend production build
npm run build -w @krikbuzz/frontend

# 50-client Socket.IO fan-out test (with backend running)
node app/backend/test/loadTest.js
```

### 5. Docker Compose
```powershell
docker compose up --build -d
```

## Walkthrough Quick Answers
- **How a reconnecting fan gets missed balls**: `match:join` registers a temporary buffer BEFORE querying `Ball.find({ matchId, seq: { $gt: lastSeq } }).sort({ seq: 1 })`, joins the room, emits missed balls in order, flushes buffered live balls deduplicated by `seq`, and flips to live mode.
- **How we stop the AI from inventing stats**: All numbers are computed deterministically from MongoDB scorecards/balls; out-of-scope questions are refused immediately; LLM output passes `verifyGroundedNumbers()` which rejects any number absent from the facts JSON and falls back to the verified deterministic answer.
- **What breaks first at 100,000 fans**: Single Socket.IO node event-loop/fan-out serialization, MongoDB read/write hot spots, and in-memory rate limits — solved via Redis Pub/Sub horizontal pods, Redis Streams adapter, 1s scoreboard caching, and Redis sorted-set rate limiting.
