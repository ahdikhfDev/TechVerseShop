import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { env, emailMock, isProduction } from "../env";
import { AppError } from "../errors";
import { logger } from "../logger";
import { newId } from "../ids";
import { renderEmail, type EmailData } from "./templates";

export interface EnqueueEmailInput {
  to: string;
  template: string;
  data: EmailData;
  orderId?: string | null;
  userId?: string | null;
}

export async function enqueueEmail(input: EnqueueEmailInput) {
  const { subject, html } = renderEmail(input.template, input.data);
  const log = await prisma.emailLog.create({
    data: {
      id: newId(),
      toEmail: input.to.toLowerCase(),
      template: input.template,
      subject,
      payload: { html, data: input.data } as unknown as Prisma.InputJsonValue,
      status: "queued",
      orderId: input.orderId,
      userId: input.userId,
    },
  });
  await prisma.job.create({
    data: {
      id: newId(),
      type: "email",
      payload: { emailLogId: log.id } as Prisma.InputJsonValue,
      nextRunAt: new Date(),
    },
  });
  return log;
}

export async function sendEmailLog(logId: string): Promise<void> {
  const log = await prisma.emailLog.findUnique({ where: { id: logId } });
  if (!log) throw new AppError("EMAIL_DELIVERY_FAILED");
  if (log.status === "sent") return;

  const payload = log.payload as { html?: string } | null;
  if (!payload?.html) {
    await prisma.emailLog.update({
      where: { id: log.id },
      data: { status: "failed", error: "payload_missing" },
    });
    throw new AppError("EMAIL_DELIVERY_FAILED");
  }

  if (emailMock) {
    const outbox = path.resolve(process.cwd(), env.LOCAL_STORAGE_DIR, "outbox");
    mkdirSync(outbox, { recursive: true });
    const file = path.join(outbox, `${log.id}.html`);
    writeFileSync(file, payload.html, "utf8");
    await prisma.emailLog.update({
      where: { id: log.id },
      data: { status: "sent", sentAt: new Date(), error: null },
    });
    logger.info(
      { to: log.toEmail.replace(/^(.).*(@.*)$/, "$1***$2"), template: log.template, outbox: file },
      "email (mock) written to outbox",
    );
    return;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [log.toEmail],
        subject: log.subject ?? "TechVerse",
        html: payload.html,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      const body = (await response.text().catch(() => "")).slice(0, 300);
      throw new Error(`RESEND_${response.status}: ${body}`);
    }
    await prisma.emailLog.update({
      where: { id: log.id },
      data: { status: "sent", sentAt: new Date(), error: null },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 500) : "email_failed";
    await prisma.emailLog.update({
      where: { id: log.id },
      data: { status: "failed", error: message },
    });
    throw new AppError("EMAIL_DELIVERY_FAILED", { message });
  }
}

export async function retryEmailLog(logId: string): Promise<void> {
  const log = await prisma.emailLog.findUnique({ where: { id: logId } });
  if (!log) throw new AppError("NOT_FOUND");
  await prisma.emailLog.update({ where: { id: log.id }, data: { status: "queued", error: null } });
  await prisma.job.create({
    data: {
      id: newId(),
      type: "email",
      payload: { emailLogId: log.id } as Prisma.InputJsonValue,
      nextRunAt: new Date(),
    },
  });
}

export function outboxUrl(logId: string): string {
  return `/api/admin/emails/${logId}/preview`;
}

export { isProduction };
