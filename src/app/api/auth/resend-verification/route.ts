import type { NextRequest } from "next/server";
import { fail, ok, rateLimit, clientIp } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { sendVerificationEmail, claimGuestEntitlements } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";

export async function POST(req: NextRequest) {
  try {
    const session = await guard(req);
    if (!session) throw new AppError("UNAUTHORIZED");
    rateLimit(`verify-resend:${session.user.id}`, 3, 30 * 60_000);
    rateLimit(`verify-resend-ip:${clientIp(req)}`, 10, 30 * 60_000);
    if (session.user.emailVerifiedAt) {
      return ok({ message: "Email sudah terverifikasi." }, req);
    }
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) throw new AppError("UNAUTHORIZED");
    await sendVerificationEmail(user.id, user.email, user.name);
    await claimGuestEntitlements(user.id, user.email);
    return ok({ message: "Email verifikasi sudah dikirim ulang." }, req);
  } catch (error) {
    return fail(error, req);
  }
}
