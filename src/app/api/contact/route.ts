import type { NextRequest } from "next/server";
import { clientIp, fail, ok, parseBody, rateLimit } from "@/lib/api";
import { contactSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { newId } from "@/lib/ids";
import { getSessionFromRequest } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  try {
    rateLimit(`contact:${clientIp(req)}`, 4, 60 * 60_000);
    const input = await parseBody(req, contactSchema);
    const session = await getSessionFromRequest(req);
    await prisma.supportMessage.create({
      data: {
        id: newId(),
        name: input.name,
        email: input.email.toLowerCase(),
        orderNumber: input.orderNumber || null,
        message: input.message,
        userId: session?.user.id ?? null,
      },
    });
    return ok({
      message: "Pesan terkirim. Tim support membalas lewat email pada hari kerja.",
    }, req);
  } catch (error) {
    return fail(error, req);
  }
}
