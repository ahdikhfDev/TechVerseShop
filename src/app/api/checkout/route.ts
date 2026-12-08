import type { NextRequest } from "next/server";
import { created, fail, parseBody, rateLimit, clientIp } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { checkoutSchema } from "@/lib/validation";
import { getExistingCart } from "@/lib/commerce/cart";
import { createOrder } from "@/lib/commerce/orders";
import { addOrderAccess } from "@/lib/auth/order-access";
import { createSession } from "@/lib/auth/session";
import { registerUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";

export async function POST(req: NextRequest) {
  try {
    const session = await guard(req);
    rateLimit(`checkout:${session?.user.id ?? clientIp(req)}`, 20, 60 * 60_000);
    const input = await parseBody(req, checkoutSchema);

    let userId = session?.user.id ?? null;
    if (session) {
      input.email = session.user.email;
      input.createAccount = false;
      input.password = "";
    }

    let cart = await getExistingCart(userId);
    if (!cart && userId) {
      const guestCart = await getExistingCart(null);
      if (guestCart) cart = guestCart;
    }
    if (!cart || cart.items.length === 0) throw new AppError("CART_EMPTY");

    if (!userId && input.createAccount) {
      if (!input.password || input.password.length < 12) {
        throw new AppError("VALIDATION_ERROR", {
          message: "Password akun minimal 12 karakter.",
          details: [{ field: "password", message: "Minimal 12 karakter." }],
        });
      }
      const existing = await prisma.user.findUnique({ where: { email: input.email } });
      if (existing) {
        throw new AppError("VALIDATION_ERROR", {
          message: "Email sudah punya akun. Masuk dulu untuk melanjutkan.",
          details: [{ field: "email", message: "Email sudah terdaftar." }],
        });
      }
      const user = await registerUser({
        name: input.name,
        email: input.email,
        password: input.password,
      });
      await createSession(user.id, true, req);
      userId = user.id;
    }

    const result = await createOrder(
      {
        email: input.email,
        name: input.name,
        phone: input.phone || null,
        couponCode: input.couponCode || cart.couponCode,
        acceptTerms: input.acceptTerms,
        cartId: cart.id,
        userId,
      },
      input.idempotencyKey,
    );

    await addOrderAccess(result.orderNumber);

    return created(
      {
        orderNumber: result.orderNumber,
        status: result.status,
        total: result.total,
        paymentUrl: result.paymentUrl,
        providerUnavailable: result.providerUnavailable,
        replayed: result.replayed,
      },
      req,
    );
  } catch (error) {
    return fail(error, req);
  }
}
