# Background jobs (P2-01)

## Current implementation

- **`apps/api/src/lib/task-queue.js`** — in-process queue (max 5 concurrent jobs per PM2 worker).
- Used for WhatsApp attendance/test notifications so HTTP handlers return quickly.

## BullMQ upgrade (when you have Redis TCP)

Upstash REST (`UPSTASH_REDIS_REST_*`) does **not** work with BullMQ. You need a Redis URL with the Redis protocol, e.g.:

```env
REDIS_URL=redis://default:password@your-redis-host:6379
```

Then add BullMQ + a dedicated worker process:

```bash
pnpm --filter @lincly/api add bullmq ioredis
node apps/api/src/workers/whatsapp-worker.js
```

Run the worker under PM2 as a separate app alongside `lincly-api`.

## Read replica (P2-02)

Set optional:

```env
DATABASE_READ_URL=postgresql://...
```

Dashboard MV reads use `readDb` when configured.
