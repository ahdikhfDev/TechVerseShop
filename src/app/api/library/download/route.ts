import type { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, parseBody, rateLimit } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { createLibraryGrant } from "@/lib/access";
import { AppError } from "@/lib/errors";
import { env } from "@/lib/env";

const schema = z.object({ productId: z.string().min(1) });

export async function POST(req: NextRequest) {
  try {
    const session = await guard(req);
    if (!session) throw new AppError("UNAUTHORIZED");
    rateLimit(`library-download:${session.user.id}`, 30, 60 * 60_000);
    const { productId } = await parseBody(req, schema);
    const { grant, token } = await createLibraryGrant(session.user.id, productId);
    return ok(
      {
        url: `${env.APP_BASE_URL}/download/${token}`,
        expiresAt: grant.expiresAt,
        maxDownloads: grant.maxDownloads,
      },
      req,
    );
  } catch (error) {
    return fail(error, req);
  }
}
