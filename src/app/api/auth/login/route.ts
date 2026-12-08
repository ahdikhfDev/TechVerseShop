import type { NextRequest } from "next/server";
import { fail, ok, parseBody, rateLimit, clientIp } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { login } from "@/lib/auth/session";
import { mergeGuestCart } from "@/lib/commerce/cart";
import { AppError } from "@/lib/errors";
import { assertOrigin } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    assertOrigin(req);
    rateLimit(`login:${clientIp(req)}`, 12, 15 * 60_000);
    const input = await parseBody(req, loginSchema);
    rateLimit(`login:${input.email.toLowerCase()}`, 8, 15 * 60_000);
    const result = await login(input.email, input.password, input.remember ?? false, req);
    if (!result) throw new AppError("INVALID_CREDENTIALS");
    await mergeGuestCart(result.user.id);
    return ok({
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        emailVerifiedAt: result.user.emailVerifiedAt,
      },
    }, req);
  } catch (error) {
    return fail(error, req);
  }
}
