import type { NextRequest } from "next/server";
import { fail, ok, rateLimit } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { settleMockPayment } from "@/lib/commerce/orders";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { hasOrderAccess } from "@/lib/auth/order-access";
import { addOrderAccess } from "@/lib/auth/order-access";

async function authorize(req: NextRequest, orderNumber: string) {
  const session = await guard(req);
  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order) throw new AppError("NOT_FOUND");
  const owns =
    (session && order.userId === session.user.id) ||
    (session && order.email.toLowerCase() === session.user.email.toLowerCase()) ||
    (session && session.user.role !== "customer") ||
    hasOrderAccess(req, orderNumber);
  if (!owns) throw new AppError("FORBIDDEN");
  return order;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> },
) {
  try {
    const { orderNumber } = await params;
    rateLimit(`simulate:${orderNumber}`, 10, 60 * 60_000);
    await authorize(req, orderNumber);
    const result = await settleMockPayment(orderNumber);
    await addOrderAccess(orderNumber);
    return ok({ ...result, orderNumber }, req);
  } catch (error) {
    return fail(error, req);
  }
}
