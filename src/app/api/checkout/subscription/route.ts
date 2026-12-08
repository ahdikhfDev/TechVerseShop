import type { NextRequest } from "next/server";
import { created, fail, parseBody, rateLimit } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { subscriptionCheckoutSchema } from "@/lib/validation";
import { createSubscriptionOrder } from "@/lib/commerce/orders";
import { addOrderAccess } from "@/lib/auth/order-access";
import { AppError } from "@/lib/errors";

export async function POST(req: NextRequest) {
  try {
    const session = await guard(req);
    if (!session) throw new AppError("UNAUTHORIZED");
    rateLimit(`checkout-sub:${session.user.id}`, 10, 60 * 60_000);
    const input = await parseBody(req, subscriptionCheckoutSchema);
    const result = await createSubscriptionOrder(
      session.user.id,
      input.planId,
      input.idempotencyKey,
      input.acceptTerms,
    );
    await addOrderAccess(result.orderNumber);
    return created(
      {
        orderNumber: result.orderNumber,
        status: result.status,
        total: result.total,
        paymentUrl: result.paymentUrl,
        providerUnavailable: result.providerUnavailable,
        replayed: result.replayed,
      },
      req,
    );
  } catch (error) {
    return fail(error, req);
  }
}
