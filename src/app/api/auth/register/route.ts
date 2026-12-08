import type { NextRequest } from "next/server";
import { created, fail, parseBody, rateLimit, clientIp } from "@/lib/api";
import { registerSchema } from "@/lib/validation";
import { registerUser } from "@/lib/auth";
import { createSession } from "@/lib/auth/session";
import { mergeGuestCart } from "@/lib/commerce/cart";
import { assertOrigin } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    assertOrigin(req);
    rateLimit(`register:${clientIp(req)}`, 5, 60 * 60_000);
    const input = await parseBody(req, registerSchema);
    const user = await registerUser(input);
    await createSession(user.id, true, req);
    await mergeGuestCart(user.id);
    return created({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerifiedAt: user.emailVerifiedAt,
      },
    }, req);
  } catch (error) {
    return fail(error, req);
  }
}
