import type { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, parseBody } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { cancelSubscription } from "@/lib/subscriptions";
import { AppError } from "@/lib/errors";

const schema = z.object({ subscriptionId: z.string().min(1) });

export async function POST(req: NextRequest) {
  try {
    const session = await guard(req);
    if (!session) throw new AppError("UNAUTHORIZED");
    const { subscriptionId } = await parseBody(req, schema);
    const subscription = await cancelSubscription(session.user.id, subscriptionId);
    if (!subscription) throw new AppError("NOT_FOUND");
    return ok({ status: subscription.status, cancelAtPeriodEnd: subscription.cancelAtPeriodEnd }, req);
  } catch (error) {
    return fail(error, req);
  }
}
