import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { randomToken, sha256 } from "../ids";
import { prisma } from "../db";
import { env, isProduction } from "../env";
import { AppError } from "../errors";
import { verifyPassword } from "./password";
import type { UserRole } from "@prisma/client";

export const SESSION_COOKIE = "tv_session";
export const CSRF_COOKIE = "tv_csrf";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  emailVerifiedAt: Date | null;
}

export interface AuthSession {
  id: string;
  csrfToken: string;
  expiresAt: Date;
  user: AuthUser;
}

function baseCookie() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProduction,
    path: "/",
  };
}

export function sessionCookieOptions(maxAgeMs: number) {
  return { ...baseCookie(), maxAge: Math.floor(maxAgeMs / 1000) };
}

export function csrfCookieOptions(maxAgeMs: number) {
  return { ...baseCookie(), httpOnly: false, maxAge: Math.floor(maxAgeMs / 1000) };
}

export function clearCookieOptions() {
  return { ...baseCookie(), maxAge: 0 };
}

export async function createSession(
  userId: string,
  remember: boolean,
  req?: NextRequest,
): Promise<{ csrfToken: string; expiresAt: Date; maxAgeMs: number }> {
  const token = randomToken(32);
  const csrfToken = randomToken(32);
  const maxAgeMs = remember ? 30 * 24 * 60 * 60 * 1000 : 8 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + maxAgeMs);

  await prisma.session.create({
    data: {
      id: (await import("../ids")).newId(),
      userId,
      tokenHash: sha256(token),
      csrfToken,
      expiresAt,
      ip: req?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: req?.headers.get("user-agent")?.slice(0, 255) ?? null,
    },
  });

  const sessions = await prisma.session.findMany({
    where: { userId },
    orderBy: { lastUsedAt: "desc" },
    select: { id: true },
  });
  if (sessions.length > 5) {
    await prisma.session.deleteMany({ where: { id: { in: sessions.slice(5).map((s) => s.id) } } });
  }

  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions(maxAgeMs));
  store.set(CSRF_COOKIE, csrfToken, csrfCookieOptions(maxAgeMs));

  return { csrfToken, expiresAt, maxAgeMs };
}

async function loadSession(tokenHash: string): Promise<AuthSession | null> {
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  if (Date.now() - session.lastUsedAt.getTime() > 8 * 60 * 60 * 1000) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  if (!session.user.isActive) return null;

  if (Date.now() - session.lastUsedAt.getTime() > 5 * 60 * 1000) {
    await prisma.session
      .update({ where: { id: session.id }, data: { lastUsedAt: new Date() } })
      .catch(() => undefined);
  }

  return {
    id: session.id,
    csrfToken: session.csrfToken,
    expiresAt: session.expiresAt,
    user: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role,
      emailVerifiedAt: session.user.emailVerifiedAt,
    },
  };
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return loadSession(sha256(token));
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getCurrentSession();
  return session?.user ?? null;
}

export async function getSessionFromRequest(req: NextRequest): Promise<AuthSession | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return loadSession(sha256(token));
}

export async function login(
  email: string,
  password: string,
  remember: boolean,
  req?: NextRequest,
) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || !user.isActive || !user.passwordHash) return null;
  if (!(await verifyPassword(user.passwordHash, password))) return null;
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await prisma.entitlement
    .updateMany({ where: { email: user.email, userId: null }, data: { userId: user.id } })
    .catch(() => undefined);
  await prisma.order
    .updateMany({ where: { email: user.email, userId: null }, data: { userId: user.id } })
    .catch(() => undefined);
  const session = await createSession(user.id, remember, req);
  return { user, ...session };
}

export async function destroySession(sessionId?: string): Promise<void> {
  if (sessionId) {
    await prisma.session.delete({ where: { id: sessionId } }).catch(() => undefined);
  }
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(CSRF_COOKIE);
}

export async function requireUser(next = "/library"): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/masuk?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireStaff(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "support")) {
    redirect("/admin/login");
  }
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireStaff();
  if (user.role !== "admin") redirect("/admin");
  return user;
}

export async function requireApiUser(req: NextRequest): Promise<AuthSession> {
  const session = await getSessionFromRequest(req);
  if (!session) throw new AppError("UNAUTHORIZED");
  return session;
}

export async function requireApiStaff(req: NextRequest): Promise<AuthSession> {
  const session = await requireApiUser(req);
  if (session.user.role !== "admin" && session.user.role !== "support") {
    throw new AppError("FORBIDDEN");
  }
  return session;
}

export async function requireApiAdmin(req: NextRequest): Promise<AuthSession> {
  const session = await requireApiUser(req);
  if (session.user.role !== "admin") throw new AppError("FORBIDDEN");
  return session;
}

export function assertCsrf(req: NextRequest, session: AuthSession): void {
  const header = req.headers.get("x-csrf-token") ?? "";
  const cookie = req.cookies.get(CSRF_COOKIE)?.value ?? "";
  if (!header || !cookie || header !== session.csrfToken || cookie !== session.csrfToken) {
    throw new AppError("FORBIDDEN", { message: "Token keamanan tidak valid. Muat ulang halaman." });
  }
}

export const AUTH_BASE_URL = env.APP_BASE_URL;
