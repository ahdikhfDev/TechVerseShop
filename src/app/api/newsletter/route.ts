import type { NextRequest } from "next/server";
import { clientIp, fail, ok, parseBody, rateLimit } from "@/lib/api";
import { newsletterSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { newId } from "@/lib/ids";

export async function POST(req: NextRequest) {
  try {
    rateLimit(`newsletter:${clientIp(req)}`, 8, 60 * 60_000);
    const { email, source } = await parseBody(req, newsletterSchema);
    await prisma.newsletterSubscriber.upsert({
      where: { email: email.toLowerCase() },
      create: {
        id: newId(),
        email: email.toLowerCase(),
        source: source ?? "home",
        status: "subscribed",
      },
      update: { status: "subscribed", unsubscribedAt: null },
    });
    return ok({ message: "Terima kasih sudah berlangganan." }, req);
  } catch (error) {
    return fail(error, req);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const email = url.searchParams.get("email")?.trim().toLowerCase();
    if (!email) return ok({ message: "Email tidak ditemukan." }, req);
    await prisma.newsletterSubscriber.updateMany({
      where: { email },
      data: { status: "unsubscribed", unsubscribedAt: new Date() },
    });
    return ok({ message: "Kamu sudah berhenti berlangganan." }, req);
  } catch (error) {
    return fail(error, req);
  }
}
