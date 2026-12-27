# Krikbuzz Live Deployment Guide

## Option 1: Docker Compose (MongoDB + Redis + Backend + Frontend)
```powershell
docker compose up --build -d
```
- Frontend: `http://localhost:8080`
- Backend API: `http://localhost:5000/api/health`
- MongoDB: `mongodb://mongodb:27017/krikbuzz_live` (internal) / `mongodb://127.0.0.1:27017/krikbuzz_live` (host)
- Redis: `redis://redis:6379` (internal) / `redis://127.0.0.1:6379` (host)

## Option 2: Multi-Instance Horizontal Scaling (Redis Pub/Sub)
Run two backend instances pointing at the same MongoDB & Redis:
```powershell
# Terminal 1
$env:PORT=5000; $env:REDIS_URL="redis://127.0.0.1:6379"; npm run start -w @krikbuzz/backend
# Terminal 2
$env:PORT=5001; $env:REDIS_URL="redis://127.0.0.1:6379"; npm run start -w @krikbuzz/backend
```
- Redis distributed lock (`krikbuzz:simulator:lock`) guarantees only ONE instance advances the `demo` match simulator at a time.
- Redis Pub/Sub (`krikbuzz:broadcast`) fans out every delivery, commentary line, chat message, and leaderboard update to clients connected to BOTH instances.

## What Breaks First at 100,000 Fans?
1. **Single Node.js Socket.IO process memory & event loop** — mitigate via Redis Pub/Sub + horizontal backend pods behind a sticky-session / L7 WebSocket load balancer.
2. **Fan-out serialization cost** — broadcasting identical JSON payloads to 100k sockets inside one loop blocks CPU; move to Socket.IO Redis Streams Adapter or dedicated fan-out edge workers.
3. **MongoDB hot write/read contention** — index `(matchId, seq)` and `(matchId, inningsId, over)`, cache `scoreboard` snapshots in Redis (1s TTL), and avoid per-viewer DB queries on every ball.
4. **Chat bursts & rate-limiting** — enforce Redis sorted-set sliding windows (`5 msgs / 10s`) and shard chat rooms if traffic spikes.
