import type { NextRequest } from "next/server";
import { fail, ok, parseBody } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { profileSchema } from "@/lib/validation";
import { updateProfile } from "@/lib/auth";
import { AppError } from "@/lib/errors";

export async function POST(req: NextRequest) {
  try {
    const session = await guard(req);
    if (!session) throw new AppError("UNAUTHORIZED");
    const input = await parseBody(req, profileSchema);
    const user = await updateProfile(session.user.id, {
      name: input.name,
      phone: input.phone || null,
      newsletterOptIn: input.newsletterOptIn,
    });
    return ok({ id: user.id, name: user.name, phone: user.phone }, req);
  } catch (error) {
    return fail(error, req);
  }
}
