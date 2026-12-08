import type { NextRequest } from "next/server";
import { fail, ok, parseBody } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { passwordChangeSchema } from "@/lib/validation";
import { changePassword } from "@/lib/auth";
import { AppError } from "@/lib/errors";

export async function POST(req: NextRequest) {
  try {
    const session = await guard(req);
    if (!session) throw new AppError("UNAUTHORIZED");
    const input = await parseBody(req, passwordChangeSchema);
    await changePassword(session.user.id, input.currentPassword, input.newPassword);
    return ok({ message: "Password diperbarui." }, req);
  } catch (error) {
    return fail(error, req);
  }
}
