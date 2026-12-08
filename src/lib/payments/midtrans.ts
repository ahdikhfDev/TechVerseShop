import { createHash, timingSafeEqual } from "node:crypto";
import { env, midtransMock } from "../env";
import { logger } from "../logger";

export interface SnapInput {
  orderNumber: string;
  attempt: number;
  amount: number;
  customer: { name: string; email: string; phone?: string | null };
  items: Array<{ id: string; name: string; price: number }>;
}

export interface SnapResult {
  token: string;
  redirectUrl: string;
  raw: unknown;
}

function baseUrl(): string {
  return env.MIDTRANS_IS_PRODUCTION
    ? "https://app.midtrans.com"
    : "https://app.sandbox.midtrans.com";
}

function authHeader(): string {
  return `Basic ${Buffer.from(`${env.MIDTRANS_SERVER_KEY}:`).toString("base64")}`;
}

export function isMock(): boolean {
  return midtransMock;
}

export async function createSnapTransaction(input: SnapInput): Promise<SnapResult> {
  if (midtransMock) {
    const token = `mock_${input.orderNumber}_${input.attempt}`;
    return {
      token,
      redirectUrl: `${env.APP_BASE_URL}/order/${input.orderNumber}?mockPayment=1`,
      raw: { mock: true, token },
    };
  }

  const response = await fetch(`${baseUrl()}/snap/v1/transactions`, {
    method: "POST",
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: `TV-${input.orderNumber}-${input.attempt}`,
        gross_amount: input.amount,
      },
      item_details: input.items.map((item) => ({
        id: item.id.slice(0, 50),
        price: item.price,
        quantity: 1,
        name: item.name.slice(0, 50),
      })),
      customer_details: {
        first_name: input.customer.name.split(/\s+/)[0]?.slice(0, 50) ?? "Pelanggan",
        email: input.customer.email,
        ...(input.customer.phone ? { phone: input.customer.phone } : {}),
      },
      callbacks: {
        finish: `${env.APP_BASE_URL}/order/${input.orderNumber}`,
      },
      expiry: { unit: "minutes", duration: 60 },
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    logger.error({ orderNumber: input.orderNumber, status: response.status, body: body.slice(0, 300) }, "midtrans create failed");
    throw new Error(`MIDTRANS_${response.status}`);
  }
  const data = (await response.json()) as { token?: string; redirect_url?: string };
  if (!data.token || !data.redirect_url) throw new Error("MIDTRANS_INVALID_RESPONSE");
  return { token: data.token, redirectUrl: data.redirect_url, raw: data };
}

export function verifySignature(input: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  if (!env.MIDTRANS_SERVER_KEY) return false;
  const expected = createHash("sha512")
    .update(`${input.orderId}${input.statusCode}${input.grossAmount}${env.MIDTRANS_SERVER_KEY}`)
    .digest("hex");
  const actual = input.signatureKey.toLowerCase();
  if (expected.length !== actual.length) return false;
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
  } catch {
    return false;
  }
}

export async function getTransactionStatus(orderId: string) {
  if (midtransMock) return null;
  const response = await fetch(`${baseUrl()}/v2/${encodeURIComponent(orderId)}/status`, {
    headers: { Authorization: authHeader(), Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`MIDTRANS_STATUS_${response.status}`);
  return (await response.json()) as {
    order_id: string;
    transaction_status: string;
    fraud_status?: string;
    status_code?: string;
    transaction_id?: string;
    payment_type?: string;
    gross_amount?: string;
    settlement_time?: string;
  };
}

export function providerOrderId(orderNumber: string, attempt: number): string {
  return `TV-${orderNumber}-${attempt}`;
}
