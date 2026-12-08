import type { NextRequest } from "next/server";
import { noContent, fail } from "@/lib/api";
import { destroySession, getSessionFromRequest, assertCsrf } from "@/lib/auth/session";
import { assertOrigin } from "@/lib/api";
import { AppError } from "@/lib/errors";

export async function POST(req: NextRequest) {
  try {
    assertOrigin(req);
    const session = await getSessionFromRequest(req);
    if (session) assertCsrf(req, session);
    else if (req.cookies.get("tv_session")) throw new AppError("UNAUTHORIZED");
    await destroySession(session?.id);
    return noContent(req);
  } catch (error) {
    return fail(error, req);
  }
}
