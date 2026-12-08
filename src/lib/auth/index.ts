import { prisma } from "../db";
import { AppError } from "../errors";
import { env } from "../env";
import { addMinutes } from "../date";
import { newId, randomToken, sha256 } from "../ids";
import { enqueueEmail } from "../email";
import { hashPassword, verifyPassword } from "./password";
import { audit } from "../audit";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  newsletterOptIn?: boolean;
}

export async function registerUser(input: RegisterInput) {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (name.length < 2) {
    throw new AppError("VALIDATION_ERROR", {
      message: "Nama minimal 2 karakter.",
      details: [{ field: "name", message: "Nama minimal 2 karakter." }],
    });
  }
  try {
    if (input.password.length < 12) throw new Error("Password minimal 12 karakter.");
  } catch (error) {
    throw new AppError("VALIDATION_ERROR", {
      message: error instanceof Error ? error.message : "Password tidak valid.",
      details: [{ field: "password", message: "Minimal 12 karakter." }],
    });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError("VALIDATION_ERROR", {
      message: "Email sudah terdaftar. Masuk ke akun kamu.",
      details: [{ field: "email", message: "Email sudah terdaftar." }],
    });
  }

  const user = await prisma.user.create({
    data: {
      id: newId(),
      email,
      name,
      passwordHash: await hashPassword(input.password),
      role: "customer",
      newsletterOptIn: input.newsletterOptIn ?? true,
    },
  });

  if (user.newsletterOptIn) {
    await prisma.newsletterSubscriber.upsert({
      where: { email },
      create: { id: newId(), email, source: "register" },
      update: { status: "subscribed", unsubscribedAt: null },
    });
  }

  await sendVerificationEmail(user.id, user.email, user.name);
  await audit({
    actorUserId: user.id,
    action: "auth.register",
    entityType: "user",
    entityId: user.id,
    after: { email },
  });
  return user;
}

export async function sendVerificationEmail(userId: string, email: string, name: string) {
  const recent = await prisma.emailVerificationToken.findFirst({
    where: { userId, usedAt: null, createdAt: { gt: addMinutes(new Date(), -2) } },
  });
  if (recent) return;

  await prisma.emailVerificationToken.deleteMany({ where: { userId, usedAt: null } });
  const token = randomToken(32);
  await prisma.emailVerificationToken.create({
    data: {
      id: newId(),
      userId,
      tokenHash: sha256(token),
      expiresAt: addMinutes(new Date(), 24 * 60),
    },
  });
  await enqueueEmail({
    to: email,
    template: "verify_email",
    userId,
    data: {
      name,
      verifyUrl: `${env.APP_BASE_URL}/verifikasi?token=${token}`,
      expiresMinutes: 24 * 60,
    },
  });
}

export async function verifyEmail(rawToken: string) {
  const token = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: sha256(rawToken) },
    include: { user: true },
  });
  if (!token || token.usedAt || token.expiresAt <= new Date()) {
    throw new AppError("VALIDATION_ERROR", {
      message: "Tautan verifikasi tidak valid atau sudah kedaluwarsa.",
    });
  }
  const now = new Date();
  await prisma.$transaction([
    prisma.emailVerificationToken.update({ where: { id: token.id }, data: { usedAt: now } }),
    prisma.user.update({
      where: { id: token.userId },
      data: { emailVerifiedAt: token.user.emailVerifiedAt ?? now },
    }),
    prisma.entitlement.updateMany({
      where: { email: token.user.email, userId: null },
      data: { userId: token.userId },
    }),
  ]);
  return token.user;
}

export async function requestPasswordReset(emailInput: string) {
  const email = emailInput.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) return { sent: false };

  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
  const token = randomToken(32);
  await prisma.passwordResetToken.create({
    data: {
      id: newId(),
      userId: user.id,
      tokenHash: sha256(token),
      expiresAt: addMinutes(new Date(), 60),
    },
  });
  await enqueueEmail({
    to: user.email,
    template: "reset_password",
    userId: user.id,
    data: {
      name: user.name,
      resetUrl: `${env.APP_BASE_URL}/reset-password?token=${token}`,
      expiresMinutes: 60,
    },
  });
  return { sent: true };
}

export async function resetPassword(rawToken: string, password: string) {
  if (password.length < 12) {
    throw new AppError("VALIDATION_ERROR", { message: "Password minimal 12 karakter." });
  }
  const token = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: sha256(rawToken) },
  });
  if (!token || token.usedAt || token.expiresAt <= new Date()) {
    throw new AppError("VALIDATION_ERROR", { message: "Tautan reset tidak valid atau sudah kedaluwarsa." });
  }
  const now = new Date();
  await prisma.$transaction([
    prisma.passwordResetToken.update({ where: { id: token.id }, data: { usedAt: now } }),
    prisma.user.update({
      where: { id: token.userId },
      data: { passwordHash: await hashPassword(password) },
    }),
    prisma.session.deleteMany({ where: { userId: token.userId } }),
  ]);
  await audit({
    actorUserId: token.userId,
    action: "auth.password_reset",
    entityType: "user",
    entityId: token.userId,
  });
  return { ok: true };
}

export async function changePassword(userId: string, currentPassword: string, nextPassword: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.passwordHash) throw new AppError("UNAUTHORIZED");
  if (!(await verifyPassword(user.passwordHash, currentPassword))) {
    throw new AppError("INVALID_CREDENTIALS", { message: "Password saat ini salah." });
  }
  if (nextPassword.length < 12) {
    throw new AppError("VALIDATION_ERROR", { message: "Password baru minimal 12 karakter." });
  }
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(nextPassword) },
  });
  await audit({ actorUserId: userId, action: "auth.password_change", entityType: "user", entityId: userId });
}

export async function updateProfile(
  userId: string,
  input: { name: string; phone?: string | null; newsletterOptIn?: boolean },
) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      name: input.name.trim().slice(0, 120),
      phone: input.phone?.trim() || null,
      ...(input.newsletterOptIn === undefined ? {} : { newsletterOptIn: input.newsletterOptIn }),
    },
  });
  if (input.newsletterOptIn !== undefined) {
    await prisma.newsletterSubscriber.upsert({
      where: { email: user.email },
      create: { id: newId(), email: user.email, source: "account" },
      update:
        input.newsletterOptIn
          ? { status: "subscribed", unsubscribedAt: null }
          : { status: "unsubscribed", unsubscribedAt: new Date() },
    });
  }
  return user;
}

/** Guest purchases are keyed by email, so attach them when the account signs in. */
export async function claimGuestEntitlements(userId: string, email: string) {
  await prisma.entitlement.updateMany({
    where: { email: email.toLowerCase(), userId: null },
    data: { userId },
  });
  await prisma.order.updateMany({
    where: { email: email.toLowerCase(), userId: null },
    data: { userId },
  });
}
