import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { resolveDownloadGrant } from "@/lib/access";
import { signedDownloadUrl } from "@/lib/storage";
import { fail } from "@/lib/api";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const fileId = req.nextUrl.searchParams.get("file") ?? undefined;
    const resolved = await resolveDownloadGrant(token, {
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: req.headers.get("user-agent")?.slice(0, 255) ?? null,
      productFileId: fileId,
    });
    const url = await signedDownloadUrl(resolved.file.objectKey, 300);
    const response = NextResponse.redirect(url, 303);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return fail(error, req);
  }
}
