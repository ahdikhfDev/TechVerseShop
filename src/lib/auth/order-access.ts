import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env, isProduction } from "../env";

export const ORDER_ACCESS_COOKIE = "tv_order_access";

interface OrderAccessPayload {
  orders: string[];
  exp: number;
}

function sign(value: string): string {
  return createHmac("sha256", env.SESSION_SECRET).update(value).digest("base64url");
}

function encode(orders: string[]): string {
  const payload: OrderAccessPayload = {
    orders: [...new Set(orders)].slice(-30),
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

function decode(value: string | undefined): string[] {
  if (!value) return [];
  const [body, signature] = value.split(".");
  if (!body || !signature) return [];
  const expected = sign(body);
  if (
    expected.length !== signature.length ||
    !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  ) {
    return [];
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as OrderAccessPayload;
    if (payload.exp < Date.now()) return [];
    return payload.orders ?? [];
  } catch {
    return [];
  }
}

export function orderAccessFromRequest(req: NextRequest): string[] {
  return decode(req.cookies.get(ORDER_ACCESS_COOKIE)?.value);
}

export function hasOrderAccess(req: NextRequest, orderNumber: string): boolean {
  return orderAccessFromRequest(req).includes(orderNumber);
}

export async function addOrderAccess(orderNumber: string): Promise<void> {
  const store = await cookies();
  const current = decode(store.get(ORDER_ACCESS_COOKIE)?.value);
  store.set(ORDER_ACCESS_COOKIE, encode([...current, orderNumber]), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

export async function hasOrderAccessFromCookies(orderNumber: string): Promise<boolean> {
  const store = await cookies();
  return decode(store.get(ORDER_ACCESS_COOKIE)?.value).includes(orderNumber);
}
