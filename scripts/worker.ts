import "dotenv/config";
import cron from "node-cron";
import { logger } from "../src/lib/logger";
import { runJobsOnce, purgeDoneJobs } from "../src/lib/jobs";
import { expireOrders, reconcilePendingPayments } from "../src/lib/commerce/orders";
import { expireSubscriptions, sendSubscriptionReminders } from "../src/lib/subscriptions";

logger.info("standalone worker starting");

cron.schedule("* * * * *", async () => {
  try {
    const jobs = await runJobsOnce(20);
    const expiredOrders = await expireOrders();
    const expiredSubscriptions = await expireSubscriptions();
    if (jobs.processed || jobs.failed || expiredOrders || expiredSubscriptions) {
      logger.info({ jobs, expiredOrders, expiredSubscriptions }, "worker tick");
    }
  } catch (error) {
    logger.error({ err: error }, "worker tick failed");
  }
});

cron.schedule("*/2 * * * *", async () => {
  try {
    await reconcilePendingPayments();
  } catch (error) {
    logger.error({ err: error }, "reconcile failed");
  }
});

cron.schedule("0 * * * *", async () => {
  try {
    await sendSubscriptionReminders();
    await purgeDoneJobs();
  } catch (error) {
    logger.error({ err: error }, "hourly jobs failed");
  }
});

logger.info("standalone worker ready (every minute)");
