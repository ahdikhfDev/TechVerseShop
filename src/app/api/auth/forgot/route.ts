import type { NextRequest } from "next/server";
import { fail, ok, parseBody, rateLimit, clientIp, assertOrigin } from "@/lib/api";
import { forgotSchema } from "@/lib/validation";
import { requestPasswordReset } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    assertOrigin(req);
    rateLimit(`forgot:${clientIp(req)}`, 6, 30 * 60_000);
    const { email } = await parseBody(req, forgotSchema);
    await requestPasswordReset(email);
    return ok({
      message: "Jika email terdaftar, tautan reset sudah dikirim. Cek inbox dan folder spam.",
    }, req);
  } catch (error) {
    return fail(error, req);
  }
}
