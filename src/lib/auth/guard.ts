import type { NextRequest } from "next/server";
import { assertCsrf, getSessionFromRequest, type AuthSession } from "./session";
import { assertOrigin } from "../api";

/**
 * Browser mutations: origin check + CSRF for signed-in sessions. Guests get
 * origin checks and rate limits; their cart cookie is SameSite=Lax.
 */
export async function guard(req: NextRequest, options: { csrf?: boolean } = {}): Promise<AuthSession | null> {
  assertOrigin(req);
  const session = await getSessionFromRequest(req);
  if (session && options.csrf !== false) assertCsrf(req, session);
  return session;
}
