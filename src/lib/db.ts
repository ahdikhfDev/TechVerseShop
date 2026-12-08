import { PrismaClient, Prisma } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export type Tx = Prisma.TransactionClient;

function isRetryable(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return ["P2034", "P2028"].includes(error.code);
  }
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes("deadlock") ||
    message.includes("could not serialize") ||
    message.includes("connection pool") ||
    message.includes("timeout")
  );
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Serializable transaction with bounded retry, per docs/10. */
export async function transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  const delays = [50, 150, 400];
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(fn, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5000,
        timeout: 15_000,
      });
    } catch (error) {
      lastError = error;
      if (!isRetryable(error) || attempt === delays.length - 1) throw error;
      await sleep(delays[attempt] ?? 400);
    }
  }
  throw lastError;
}
