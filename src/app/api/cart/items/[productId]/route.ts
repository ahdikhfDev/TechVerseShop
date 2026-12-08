import type { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { removeCartItem, serializeCart } from "@/lib/commerce/cart";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ productId: string }> },
) {
  try {
    const session = await guard(req);
    const { productId } = await params;
    const cart = await removeCartItem(productId, session?.user.id);
    return ok(await serializeCart(cart), req);
  } catch (error) {
    return fail(error, req);
  }
}
