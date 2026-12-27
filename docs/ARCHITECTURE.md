# Krikbuzz Live Architecture

## Baseline

No repository filesystem was attached to the code-only authoring session. The
initial baseline is therefore a greenfield npm-workspaces monorepo. Existing
repositories must merge these files rather than overwrite unrelated user code.

Runtime inspection, dependency installation and startup verification remain
separate execution tasks and are not claimed as completed.

## Target runtime

- React, JavaScript/JSX and Vite frontend.
- Tailwind CSS design system and Framer Motion interactions.
- Node.js and Express using ES modules.
- MongoDB with Mongoose as the durable source of truth.
- Socket.IO for match-room subscriptions and event delivery.
- Redis for Pub/Sub, distributed coordination and appropriate rate limits.
- JWT access authentication and server-side role authorization.
- Provider-independent AI integration with deterministic fallbacks.

## Data ownership

MongoDB owns users, matches, innings, deliveries, commentary, predictions, chat
and leaderboard inputs. Browser state is a transient projection and must never be
used as permanent match storage.

The simulator writes deliveries through the same cricket engine used by other
match-event ingestion paths. Scoreboards are derived from persisted innings and
delivery state rather than a frontend counter.

## Planned delivery flow

1. Simulator or authorized administration submits a delivery.
2. Cricket engine validates and applies scoring rules.
3. Delivery and updated innings state are persisted with an increasing sequence.
4. The local Socket.IO gateway buffers/distributes the event.
5. Redis Pub/Sub relays the persisted event to other application instances.
6. Connected clients deduplicate events by match and sequence.
7. Reconnecting clients request replay from their last acknowledged sequence.
8. Commentary generation runs asynchronously and never blocks score delivery.

## Replay boundary

A reconnecting subscription must first establish a buffering live subscription,
then determine a replay boundary, load persisted events after the client's last
sequence, deliver them in order, merge buffered events above that boundary and
finally transition to normal live delivery. Sequence deduplication closes races
between historical queries and live publication.

## Security boundaries

- AI, MongoDB, Redis and JWT secrets exist only in backend configuration.
- Roles and user identities come from verified server-side authentication.
- Clients cannot submit scores, prediction results, points or moderation verdicts.
- Admin authorization is enforced on backend routes, not only React routes.
- Demo teams, matches and users are fictional and visibly labelled.

## Workspaces

- `apps/frontend`: browser application and frontend tests.
- `apps/backend`: APIs, persistence, realtime, simulator and backend tests.
- `docs`: architecture, operations and progress records.
- `skills`: reusable design instructions.
- `tests`: cross-application integration/load tests added in later phases.