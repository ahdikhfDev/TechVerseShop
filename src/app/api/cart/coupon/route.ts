import type { NextRequest } from "next/server";
import { fail, ok, parseBody } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { applyCoupon, removeCoupon, serializeCart } from "@/lib/commerce/cart";
import { cartCouponSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const session = await guard(req);
    const { code } = await parseBody(req, cartCouponSchema);
    const cart = await applyCoupon(code, session?.user.id);
    return ok(await serializeCart(cart), req);
  } catch (error) {
    return fail(error, req);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await guard(req);
    const cart = await removeCoupon(session?.user.id);
    return ok(await serializeCart(cart), req);
  } catch (error) {
    return fail(error, req);
  }
}
