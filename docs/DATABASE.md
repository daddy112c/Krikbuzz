# Krikbuzz Live Database Architecture (MongoDB + Mongoose)

Default local URI: `mongodb://127.0.0.1:27017/krikbuzz_live`

## Core Collections & Indexes
- `users` — `email` (unique), `username` (unique), `passwordHash`, `role` (`fan` | `admin`), `totalPoints`, `correctPredictions`.
- `authsessions` — active JWT session revocation table (`tokenHash`, `expiresAt`, `revokedAt`).
- `teams` — `name` (unique), `shortName` (unique), `badge`, `primaryColor`.
- `players` — `teamId` + `battingPosition` index, `role`, `battingStyle`, `bowlingStyle`.
- `matches` — `matchId` (unique), atomic `nextBallSeq` counter (`$inc`), `status`, `isDemoMatch`.
- `innings` — `(matchId, inningsNumber)` unique, `totalRuns`, `wickets`, `legalBalls`, `extras`, `striker`, `nonStriker`, `currentBowler`, `target`.
- `balls` — `(matchId, seq)` unique, `(matchId, inningsId, over, seq)` index. Immutable event log for replay & auditing.
- `commentaries` — `ballId` unique, `(matchId, sequence)` unique.
- `battingscorecards` / `bowlingscorecards` — `(inningsId, playerId)` unique.
- `predictions` — `(userId, matchId, innings, over)` unique (database-level duplicate protection!).
- `chatmessages` — `(matchId, createdAt)` index, `moderationStatus`.
- `chatreports` / `userblocks` — community safety workflow.
- `aisummaries` — `(matchId, inningsId, kind)` unique (stores 3 innings highlights).
- `matchstatistics` — `(matchId, inningsNumber)` unique.
- `matchresults` — `matchId` unique.
- `adminauditlogs` — TTL 1 year, tracks admin actions.
