-- CreateEnum
CREATE TYPE "SummaryStatus" AS ENUM ('DRAFT', 'APPROVED');

-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "summary" JSONB,
ADD COLUMN     "summaryModel" TEXT,
ADD COLUMN     "summaryRequestedAt" TIMESTAMPTZ(3),
ADD COLUMN     "summaryStatus" "SummaryStatus";

