import type { NextRequest } from "next/server";
import { fail, ok, parseBody, rateLimit, clientIp, assertOrigin } from "@/lib/api";
import { resetSchema } from "@/lib/validation";
import { resetPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    assertOrigin(req);
    rateLimit(`reset:${clientIp(req)}`, 8, 30 * 60_000);
    const { token, password } = await parseBody(req, resetSchema);
    await resetPassword(token, password);
    return ok({ message: "Password berhasil diperbarui. Silakan masuk." }, req);
  } catch (error) {
    return fail(error, req);
  }
}
