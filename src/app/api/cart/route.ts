import type { NextRequest } from "next/server";
import { fail, ok, parseBody, rateLimit, clientIp } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { getSessionFromRequest } from "@/lib/auth/session";
import {
  addCartItem,
  getExistingCart,
  serializeCart,
  type SerializedCart,
} from "@/lib/commerce/cart";
import { cartAddSchema } from "@/lib/validation";
import { AppError } from "@/lib/errors";

const EMPTY_CART: SerializedCart = {
  id: "",
  count: 0,
  currency: "IDR",
  items: [],
  subtotal: 0,
  discountTotal: 0,
  total: 0,
  coupon: null,
};

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    const cart = await getExistingCart(session?.user.id);
    if (!cart) return ok(EMPTY_CART, req);
    return ok(await serializeCart(cart), req);
  } catch (error) {
    if (error instanceof AppError && error.code === "CART_EMPTY") return ok(EMPTY_CART, req);
    return fail(error, req);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await guard(req);
    rateLimit(`cart-add:${session?.user.id ?? clientIp(req)}`, 40, 10 * 60_000);
    const { productId } = await parseBody(req, cartAddSchema);
    const cart = await addCartItem(productId, session?.user.id);
    return ok(await serializeCart(cart), req);
  } catch (error) {
    return fail(error, req);
  }
}
