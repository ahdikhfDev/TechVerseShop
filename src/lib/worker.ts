import { logger } from "./logger";
import { runJobsOnce, purgeDoneJobs } from "./jobs";
import { expireOrders, reconcilePendingPayments } from "./commerce/orders";
import { expireSubscriptions, sendSubscriptionReminders } from "./subscriptions";
import { env } from "./env";

const globalForWorker = globalThis as unknown as {
  tvWorkerStarted?: boolean;
  tvWorkerTimers?: NodeJS.Timeout[];
};

export async function runMaintenanceOnce() {
  const jobs = await runJobsOnce(20);
  const expiredOrders = await expireOrders();
  const expiredSubscriptions = await expireSubscriptions();
  return { jobs, expiredOrders, expiredSubscriptions };
}

/**
 * In-process worker for single-instance deployments. Uses plain timers so the
 * Next instrumentation bundle never touches Node-only cron dependencies.
 * For multi-instance/serverless, set WORKER_ENABLED=false and call
 * POST /api/worker/tick from an external scheduler.
 */
export function startWorker() {
  if (globalForWorker.tvWorkerStarted) return;
  if (!env.WORKER_ENABLED) return;
  globalForWorker.tvWorkerStarted = true;
  logger.info("background worker started (in-process)");

  const maintenance = setInterval(
    () => {
      runMaintenanceOnce()
        .then((result) => {
          if (result.jobs.processed || result.jobs.failed || result.expiredOrders || result.expiredSubscriptions) {
            logger.info(result, "worker tick");
          }
        })
        .catch((error) => logger.error({ err: error }, "worker tick failed"));
    },
    60_000,
  );

  let tick = 0;
  const reconcile = setInterval(
    () => {
      tick += 1;
      reconcilePendingPayments().catch((error) =>
        logger.error({ err: error }, "payment reconcile failed"),
      );
      if (tick % 60 === 0) {
        sendSubscriptionReminders().catch((error) =>
          logger.error({ err: error }, "subscription reminders failed"),
        );
        purgeDoneJobs().catch(() => undefined);
      }
    },
    120_000,
  );

  maintenance.unref();
  reconcile.unref();
  globalForWorker.tvWorkerTimers = [maintenance, reconcile];

  runMaintenanceOnce().catch((error) => logger.error({ err: error }, "initial worker tick failed"));
}
