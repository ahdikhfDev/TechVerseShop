import type { NextRequest } from "next/server";
import { z } from "zod";
import { clientIp, fail, ok, parseBody, rateLimit } from "@/lib/api";
import { emailSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { addOrderAccess } from "@/lib/auth/order-access";
import { AppError } from "@/lib/errors";
import { getSessionFromRequest } from "@/lib/auth/session";

const schema = z.object({ email: emailSchema });

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> },
) {
  try {
    rateLimit(`order-access:${clientIp(req)}`, 20, 15 * 60_000);
    const { orderNumber } = await params;
    const { email } = await parseBody(req, schema);
    const order = await prisma.order.findUnique({ where: { orderNumber } });
    if (!order) throw new AppError("NOT_FOUND", { message: "Pesanan tidak ditemukan." });

    const session = await getSessionFromRequest(req);
    const emailMatches = order.email.toLowerCase() === email.toLowerCase();
    const userMatches = session && order.userId && order.userId === session.user.id;
    if (!emailMatches && !userMatches) {
      throw new AppError("NOT_FOUND", { message: "Email tidak cocok dengan pesanan ini." });
    }
    await addOrderAccess(orderNumber);
    return ok({ orderNumber }, req);
  } catch (error) {
    return fail(error, req);
  }
}
