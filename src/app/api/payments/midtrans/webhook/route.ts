import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { processMidtransNotification } from "@/lib/commerce/orders";
import { AppError } from "@/lib/errors";

export async function POST(req: NextRequest) {
  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  try {
    const result = await processMidtransNotification(payload);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof AppError) {
      const status = error.status >= 400 ? error.status : 400;
      logger.warn({ code: error.code, orderId: payload.order_id }, "midtrans webhook rejected");
      return NextResponse.json({ error: error.code, message: error.message }, { status });
    }
    logger.error({ err: error }, "midtrans webhook failed");
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
