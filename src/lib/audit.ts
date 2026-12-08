import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { newId } from "./ids";

export interface AuditInput {
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  ip?: string | null;
  userAgent?: string | null;
}

function jsonOrNull(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined || value === null) return undefined;
  try {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  } catch {
    return undefined;
  }
}

export async function audit(input: AuditInput, tx?: Prisma.TransactionClient) {
  const db = tx ?? prisma;
  return db.auditLog.create({
    data: {
      id: newId(),
      actorUserId: input.actorUserId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? "",
      before: jsonOrNull(input.before),
      after: jsonOrNull(input.after),
      ip: input.ip ?? null,
      userAgent: input.userAgent?.slice(0, 255) ?? null,
    },
  });
}
