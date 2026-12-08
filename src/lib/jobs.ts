import { prisma } from "./db";
import { newId } from "./ids";
import { logger } from "./logger";
import { sendEmailLog } from "./email";
import type { Prisma } from "@prisma/client";

interface JobRow {
  id: string;
  type: string;
  payload: Prisma.JsonValue;
  attempts: number;
}

export async function enqueueJob(
  type: string,
  payload: Prisma.InputJsonValue,
  options: { nextRunAt?: Date; dedupeKey?: string; db?: Prisma.TransactionClient } = {},
) {
  const db = options.db ?? prisma;
  if (options.dedupeKey) {
    return db.job.upsert({
      where: { dedupeKey: options.dedupeKey },
      create: {
        id: newId(),
        type,
        payload,
        dedupeKey: options.dedupeKey,
        nextRunAt: options.nextRunAt ?? new Date(),
      },
      update: {},
    });
  }
  return db.job.create({
    data: { id: newId(), type, payload, nextRunAt: options.nextRunAt ?? new Date() },
  });
}

async function claimJobs(limit: number): Promise<JobRow[]> {
  const stale = new Date(Date.now() - 10 * 60_000);
  await prisma.job.updateMany({
    where: { status: "running", lockedAt: { lt: stale } },
    data: { status: "queued", lockedAt: null },
  });

  return prisma.$queryRaw<JobRow[]>`
    UPDATE jobs SET status = 'running', "lockedAt" = now(), attempts = attempts + 1, "updatedAt" = now()
    WHERE id IN (
      SELECT id FROM jobs
      WHERE status = 'queued' AND "nextRunAt" <= now()
      ORDER BY "nextRunAt" ASC
      LIMIT ${limit}
      FOR UPDATE SKIP LOCKED
    )
    RETURNING id, type, payload, attempts
  `;
}

async function runJob(job: JobRow): Promise<void> {
  switch (job.type) {
    case "email": {
      const payload = job.payload as { emailLogId?: string };
      if (!payload?.emailLogId) throw new Error("emailLogId missing");
      await sendEmailLog(payload.emailLogId);
      return;
    }
    case "noop":
      return;
    default:
      throw new Error(`unknown job type: ${job.type}`);
  }
}

async function failJob(job: JobRow, error: unknown): Promise<void> {
  const message = error instanceof Error ? error.message.slice(0, 800) : String(error);
  const attempts = job.attempts;
  const terminal = attempts >= 5;
  const backoffMs = Math.min(60 * 60_000, 30_000 * 2 ** Math.max(0, attempts - 1));
  await prisma.job.update({
    where: { id: job.id },
    data: {
      status: terminal ? "failed" : "queued",
      lastError: message,
      lockedAt: null,
      nextRunAt: terminal ? new Date() : new Date(Date.now() + backoffMs),
    },
  });
  logger.warn({ jobId: job.id, type: job.type, attempts, message }, "job failed");
}

export async function runJobsOnce(limit = 10): Promise<{ processed: number; failed: number }> {
  const jobs = await claimJobs(limit);
  let processed = 0;
  let failed = 0;
  for (const job of jobs) {
    try {
      await runJob(job);
      await prisma.job.update({
        where: { id: job.id },
        data: { status: "done", lockedAt: null, lastError: null },
      });
      processed += 1;
    } catch (error) {
      failed += 1;
      await failJob(job, error).catch((updateError) => {
        logger.error({ jobId: job.id, updateError }, "failed to release job");
      });
    }
  }
  return { processed, failed };
}

export async function purgeDoneJobs(before = new Date(Date.now() - 14 * 86_400_000)) {
  const result = await prisma.job.deleteMany({
    where: { status: { in: ["done", "failed"] }, updatedAt: { lt: before } },
  });
  return result.count;
}
