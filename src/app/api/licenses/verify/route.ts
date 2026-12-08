import type { NextRequest } from "next/server";
import { clientIp, fail, ok, parseBody, rateLimit } from "@/lib/api";
import { licenseVerifySchema } from "@/lib/validation";
import { verifyLicense } from "@/lib/commerce/licenses";

export async function POST(req: NextRequest) {
  try {
    const ip = clientIp(req);
    rateLimit(`license:${ip}`, 30, 15 * 60_000);
    const input = await parseBody(req, licenseVerifySchema);
    const result = await verifyLicense({
      productSlug: input.productSlug,
      key: input.key,
      instanceId: input.instanceId,
      ip,
    });
    return ok(result, req);
  } catch (error) {
    return fail(error, req);
  }
}
