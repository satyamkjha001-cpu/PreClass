-- AlterTable
ALTER TABLE "batches" ADD COLUMN     "joinCode" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "batches_joinCode_key" ON "batches"("joinCode");
