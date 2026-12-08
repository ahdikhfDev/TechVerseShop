import type { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { prisma } from "@/lib/db";
import { storageMode } from "@/lib/storage";
import { midtransMock } from "@/lib/env";
import { emailMock } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok(
      {
        status: "ok",
        database: "up",
        storage: storageMode(),
        payments: midtransMock ? "mock" : "midtrans",
        email: emailMock ? "mock" : "resend",
        timestamp: new Date().toISOString(),
      },
      req,
    );
  } catch (error) {
    return fail(error, req);
  }
}
