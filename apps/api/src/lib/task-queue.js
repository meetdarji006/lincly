import { logger } from "../middleware/logger.js";

const MAX_CONCURRENT = 5;
let active = 0;
const pending = [];

/**
 * P2-01: In-process background job queue (PM2-safe per worker).
 * Upgrade to BullMQ when REDIS_URL (TCP) is available — see docs/BACKGROUND-JOBS.md.
 */
export function enqueueBackground(name, fn) {
  pending.push({ name, fn });
  drain();
}

function drain() {
  while (active < MAX_CONCURRENT && pending.length > 0) {
    const job = pending.shift();
    active++;
    Promise.resolve()
      .then(() => job.fn())
      .catch((err) => logger.error({ err, job: job.name }, "Background job failed"))
      .finally(() => {
        active--;
        drain();
      });
  }
}
