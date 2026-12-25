-- CreateEnum
CREATE TYPE "QuestionStatus" AS ENUM ('ANSWERING', 'UNCHECKED', 'APPROVED', 'HIDDEN', 'OFF_TOPIC');

-- CreateTable
CREATE TABLE "questions" (
    "id" UUID NOT NULL,
    "question" TEXT NOT NULL,
    "questionKey" TEXT NOT NULL,
    "shortAnswer" TEXT NOT NULL DEFAULT '',
    "steps" TEXT[],
    "example" TEXT,
    "complexity" TEXT,
    "status" "QuestionStatus" NOT NULL DEFAULT 'ANSWERING',
    "askedCount" INTEGER NOT NULL DEFAULT 0,
    "aiModel" TEXT,
    "sentToAiAt" TIMESTAMPTZ(3),
    "topicId" UUID NOT NULL,
    "documentId" UUID,
    "pageNumbers" INTEGER[],
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "questions_topicId_status_idx" ON "questions"("topicId", "status");

-- CreateIndex
CREATE INDEX "questions_documentId_idx" ON "questions"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "questions_topicId_questionKey_key" ON "questions"("topicId", "questionKey");

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

