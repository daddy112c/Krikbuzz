# Krikbuzz Live Realtime Protocol (Socket.IO + Redis Pub/Sub)

## Transport
- Engine: **Socket.IO v4** mounted on the same HTTP server as Express (`http://localhost:5000`).
- Scaling bridge: **Redis Pub/Sub** channel `krikbuzz:broadcast` with automatic in-process `EventEmitter` fallback when Redis is unavailable locally.

## Client → Server Events
- `match:join` `{ matchId, lastSeq }` (optional ack callback)
  - Subscribes socket to room `match:<matchId>`.
  - **Race-safe lossless replay**:
    1. Registers a temporary per-socket buffer BEFORE querying MongoDB.
    2. Queries `Ball.find({ matchId, seq: { $gt: lastSeq } }).sort({ seq: 1 })`.
    3. Joins the room while buffering remains active.
    4. Emits all replayed missed deliveries strictly in ascending `seq` order (`replayed: true`).
    5. Deduplicates and flushes buffered live deliveries with `seq > highestSentSeq`.
    6. Disables buffer lock and emits `match:synced`.
- `match:leave` `{ matchId }`

## Server → Client Events
- `connection:ready` `{ socketId, instanceId, connectedAt }`
- `match:synced` `{ matchId, replayedCount, lastSeq, timestamp }`
- `ball:new` — Compact delivery payload with monotonic `seq`, `over`, `ball`, `outcome`, `totalRunsAfter`, `wicketsAfter`, `legalBallsAfter`.
- `scoreboard:update` — Full live scoreboard snapshot.
- `commentary:new` — Async AI (or fallback) one-line commentary attached to `seq`.
- `chat:new` — Approved moderated fan chat message.
- `prediction:new` / `prediction:scored` — Prediction lock & scoring results.
- `leaderboard:updated` — Triggers live leaderboard refresh.
- `summary:innings` — AI innings summary with 3 highlights.
- `match:completed` / `match:reset` — Match finish and demo cycle restart (monotonic `seq` is preserved across cycles!).
