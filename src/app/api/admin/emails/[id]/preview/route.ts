import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { fail } from "@/lib/api";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getSessionFromRequest(req);
    if (!session || (session.user.role !== "admin" && session.user.role !== "support")) {
      throw new AppError("FORBIDDEN");
    }
    const { id } = await params;
    const log = await prisma.emailLog.findUnique({ where: { id } });
    if (!log) throw new AppError("NOT_FOUND");
    const payload = log.payload as { html?: string } | null;
    if (!payload?.html) throw new AppError("NOT_FOUND", { message: "Email ini tidak punya preview." });
    return new NextResponse(payload.html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:;",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return fail(error, req);
  }
}
