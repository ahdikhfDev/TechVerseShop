import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { runJobsOnce } from "@/lib/jobs";
import { expireOrders, reconcilePendingPayments } from "@/lib/commerce/orders";
import { expireSubscriptions } from "@/lib/subscriptions";
import { logger } from "@/lib/logger";

async function run(req: NextRequest) {
  const auth = req.headers.get("authorization") ?? "";
  const secret = req.nextUrl.searchParams.get("secret") ?? "";
  const allowed =
    auth === `Bearer ${env.CRON_SECRET}` || (secret.length > 0 && secret === env.CRON_SECRET);
  if (!allowed) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const jobs = await runJobsOnce(20);
    const expiredOrders = await expireOrders();
    const expiredSubscriptions = await expireSubscriptions();
    const reconciled = await reconcilePendingPayments();
    return NextResponse.json({
      ok: true,
      jobs,
      expiredOrders,
      expiredSubscriptions,
      reconciled,
      at: new Date().toISOString(),
    });
  } catch (error) {
    logger.error({ err: error }, "cron tick failed");
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return run(req);
}

export async function POST(req: NextRequest) {
  return run(req);
}
