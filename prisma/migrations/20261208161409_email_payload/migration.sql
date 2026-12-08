-- AlterTable
ALTER TABLE "email_logs" ADD COLUMN     "payload" JSONB,
ADD COLUMN     "subject" TEXT;
