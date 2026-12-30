-- CreateTable
CREATE TABLE "rate_limits" (
    "keyHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL,
    "resetsAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("keyHash")
);

-- CreateIndex
CREATE INDEX "rate_limits_resetsAt_idx" ON "rate_limits"("resetsAt");
