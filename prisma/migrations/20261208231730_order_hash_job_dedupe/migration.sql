-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "dedupeKey" TEXT;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "requestHash" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "jobs_dedupeKey_key" ON "jobs"("dedupeKey");

