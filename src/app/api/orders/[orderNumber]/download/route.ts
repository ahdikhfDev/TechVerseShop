import type { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, parseBody, rateLimit } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { prisma } from "@/lib/db";
import { hasOrderAccess } from "@/lib/auth/order-access";
import { AppError } from "@/lib/errors";
import { createDownloadGrant } from "@/lib/access";
import { getSettings } from "@/lib/settings";
import { env } from "@/lib/env";

const schema = z.object({ productId: z.string().min(1) });

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> },
) {
  try {
    const { orderNumber } = await params;
    const session = await guard(req);
    const order = await prisma.order.findUnique({ where: { orderNumber } });
    if (!order) throw new AppError("NOT_FOUND");
    const allowed =
      (session && order.userId === session.user.id) ||
      (session && order.email.toLowerCase() === session.user.email.toLowerCase()) ||
      (session && session.user.role !== "customer") ||
      hasOrderAccess(req, orderNumber);
    if (!allowed) throw new AppError("FORBIDDEN");
    rateLimit(`order-download:${orderNumber}`, 30, 60 * 60_000);

    const { productId } = await parseBody(req, schema);
    const entitlement = await prisma.entitlement.findFirst({
      where: {
        productId,
        orderItem: { orderId: order.id },
        revokedAt: null,
      },
      include: { product: true },
      orderBy: { grantedAt: "desc" },
    });
    if (!entitlement) throw new AppError("ENTITLEMENT_REVOKED");

    const settings = await getSettings();
    const { grant, token } = await createDownloadGrant(
      entitlement.id,
      "library",
      settings.grantTtlHours,
      entitlement.product.downloadLimit || settings.downloadLimit,
    );
    await prisma.downloadGrant.update({ where: { id: grant.id }, data: { context: "library" } });
    return ok(
      {
        url: `${env.APP_BASE_URL}/download/${token}`,
        expiresAt: grant.expiresAt,
      },
      req,
    );
  } catch (error) {
    return fail(error, req);
  }
}
