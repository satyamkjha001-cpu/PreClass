-- CreateEnum
CREATE TYPE "SuggestionStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "suggestionsRequestedAt" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "prerequisite_suggestions" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "pageNumbers" INTEGER[],
    "match" "PrerequisiteStatus" NOT NULL,
    "status" "SuggestionStatus" NOT NULL DEFAULT 'PENDING',
    "aiModel" TEXT NOT NULL,
    "topicId" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "matchedTopicId" UUID,
    "decidedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prerequisite_suggestions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "prerequisite_suggestions_topicId_status_idx" ON "prerequisite_suggestions"("topicId", "status");

-- CreateIndex
CREATE INDEX "prerequisite_suggestions_documentId_idx" ON "prerequisite_suggestions"("documentId");

-- CreateIndex
CREATE INDEX "prerequisite_suggestions_matchedTopicId_idx" ON "prerequisite_suggestions"("matchedTopicId");

-- AddForeignKey
ALTER TABLE "prerequisite_suggestions" ADD CONSTRAINT "prerequisite_suggestions_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prerequisite_suggestions" ADD CONSTRAINT "prerequisite_suggestions_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prerequisite_suggestions" ADD CONSTRAINT "prerequisite_suggestions_matchedTopicId_fkey" FOREIGN KEY ("matchedTopicId") REFERENCES "topics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

