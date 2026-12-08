import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ZodError, type ZodSchema } from "zod";
import { Prisma } from "@prisma/client";
import { newId } from "./ids";
import { AppError, isAppError } from "./errors";
import { logger } from "./logger";
import { env, isProduction } from "./env";

export function requestId(req?: NextRequest): string {
  return req?.headers.get("x-request-id")?.slice(0, 64) || `req_${newId()}`;
}

function headers(id: string): HeadersInit {
  return { "X-Request-Id": id };
}

export function ok<T>(data: T, req?: NextRequest, init?: ResponseInit) {
  const id = requestId(req);
  return NextResponse.json({ data }, { ...init, headers: { ...headers(id), ...init?.headers } });
}

export function list<T>(
  data: T[],
  meta: { page: number; limit: number; total: number },
  req?: NextRequest,
) {
  const id = requestId(req);
  return NextResponse.json(
    {
      data,
      meta: { ...meta, totalPages: Math.max(1, Math.ceil(meta.total / meta.limit)) },
    },
    { headers: headers(id) },
  );
}

export function created<T>(data: T, req?: NextRequest) {
  return ok(data, req, { status: 201 });
}

export function noContent(req?: NextRequest) {
  return new NextResponse(null, { status: 204, headers: headers(requestId(req)) });
}

export function fail(error: unknown, req?: NextRequest): NextResponse {
  const id = requestId(req);
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Periksa kembali data yang kamu isi.",
          details: error.issues.map((issue) => ({
            field: issue.path.join(".") || "body",
            message: issue.message,
          })),
          requestId: id,
        },
      },
      { status: 422, headers: headers(id) },
    );
  }
  if (isAppError(error)) {
    if (error.status >= 500) {
      logger.error({ requestId: id, code: error.code, err: error }, "request failed");
    }
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
          requestId: id,
        },
      },
      { status: error.status, headers: headers(id) },
    );
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Data dengan nilai tersebut sudah ada.",
            requestId: id,
          },
        },
        { status: 409, headers: headers(id) },
      );
    }
    if (error.code === "P2025") {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Data tidak ditemukan.", requestId: id } },
        { status: 404, headers: headers(id) },
      );
    }
  }
  logger.error({ requestId: id, err: error }, "unhandled API error");
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Terjadi kesalahan di server. Coba lagi sebentar.",
        requestId: id,
      },
    },
    { status: 500, headers: headers(id) },
  );
}

export async function parseBody<T>(req: NextRequest, schema: ZodSchema<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new AppError("VALIDATION_ERROR", { message: "Format JSON tidak valid." });
  }
  return schema.parse(body);
}

export function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "127.0.0.1"
  );
}

/**
 * Browser mutations must originate from APP_BASE_URL. Requests without an
 * Origin header (curl, server-to-server webhook) are allowed and protected by
 * auth/CSRF/signature instead.
 */
export function assertOrigin(req: NextRequest): void {
  const origin = req.headers.get("origin");
  if (!origin) return;
  const allowed = new URL(env.APP_BASE_URL).origin;
  if (origin !== allowed) {
    throw new AppError("FORBIDDEN", { message: "Origin permintaan tidak diizinkan." });
  }
}

const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  key: string,
  max: number,
  windowMs: number,
): void {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > max) throw new AppError("RATE_LIMITED");
}

export function isMockProviders(): boolean {
  return env.MIDTRANS_MOCK || !isProduction;
}
