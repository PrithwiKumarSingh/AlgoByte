-- CreateEnum
CREATE TYPE "RevisionFeedback" AS ENUM ('FORGOT_COMPLETELY', 'REMEMBERED_PARTIALLY', 'SOLVED_WITH_HINTS', 'SOLVED_INDEPENDENTLY', 'MASTERED');

-- CreateEnum
CREATE TYPE "RevisionScheduleStatus" AS ENUM ('SCHEDULED', 'POSTPONED', 'SKIPPED', 'COMPLETED', 'REMOVED');

-- CreateEnum
CREATE TYPE "MistakeCategory" AS ENUM ('LOGIC_ERROR', 'EDGE_CASE', 'TIME_LIMIT_EXCEEDED', 'SPACE_COMPLEXITY', 'INTEGER_OVERFLOW', 'INCORRECT_PATTERN', 'INCORRECT_DATA_STRUCTURE', 'OFF_BY_ONE', 'INCORRECT_RECURSION', 'INCORRECT_BASE_CASE', 'IMPLEMENTATION_ERROR', 'MISUNDERSTOOD_PROBLEM', 'OTHER');

-- CreateEnum
CREATE TYPE "MistakeSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "AttemptOutcome" AS ENUM ('UNABLE_TO_SOLVE', 'PARTIALLY_SOLVED', 'SOLVED_WITH_HINTS', 'SOLVED_AFTER_SOLUTION', 'SOLVED_INDEPENDENTLY');

-- AlterEnum
ALTER TYPE "ActivityType" ADD VALUE 'ATTEMPT_RECORDED';

-- CreateTable
CREATE TABLE "RevisionSchedule" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "nextReviewAt" TIMESTAMP(3) NOT NULL,
    "intervalDays" INTEGER NOT NULL DEFAULT 1,
    "repetitionCount" INTEGER NOT NULL DEFAULT 0,
    "status" "RevisionScheduleStatus" NOT NULL DEFAULT 'SCHEDULED',
    "lastReviewedAt" TIMESTAMP(3),
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RevisionSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisionEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "scheduleId" TEXT,
    "feedback" "RevisionFeedback" NOT NULL,
    "durationSeconds" INTEGER NOT NULL DEFAULT 0,
    "confidenceLevel" INTEGER,
    "previousInterval" INTEGER NOT NULL DEFAULT 1,
    "nextInterval" INTEGER NOT NULL,
    "nextReviewAt" TIMESTAMP(3) NOT NULL,
    "idempotencyKey" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RevisionEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mistake" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" "MistakeCategory" NOT NULL DEFAULT 'LOGIC_ERROR',
    "customCategory" TEXT,
    "incorrectApproach" TEXT NOT NULL,
    "whatWentWrong" TEXT NOT NULL,
    "correctApproach" TEXT NOT NULL,
    "learning" TEXT NOT NULL,
    "codeSnippet" TEXT,
    "failingTestCase" TEXT,
    "severity" "MistakeSeverity" NOT NULL DEFAULT 'MEDIUM',
    "isResolved" BOOLEAN NOT NULL DEFAULT false,
    "resolvedAt" TIMESTAMP(3),
    "isBookmarked" BOOLEAN NOT NULL DEFAULT false,
    "occurrenceCount" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Mistake_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MistakeOccurrence" (
    "id" TEXT NOT NULL,
    "mistakeId" TEXT NOT NULL,
    "revisionEventId" TEXT,
    "notes" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MistakeOccurrence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConfidenceHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "confidenceLevel" INTEGER NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'MANUAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConfidenceHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestionAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),
    "durationSeconds" INTEGER NOT NULL DEFAULT 0,
    "outcome" "AttemptOutcome" NOT NULL,
    "confidenceLevel" INTEGER,
    "approachUsed" TEXT,
    "hintsUsed" BOOLEAN NOT NULL DEFAULT false,
    "viewedSolution" BOOLEAN NOT NULL DEFAULT false,
    "solutionId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuestionAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RevisionSchedule_userId_status_nextReviewAt_idx" ON "RevisionSchedule"("userId", "status", "nextReviewAt");

-- CreateIndex
CREATE INDEX "RevisionSchedule_questionId_idx" ON "RevisionSchedule"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "RevisionSchedule_userId_questionId_key" ON "RevisionSchedule"("userId", "questionId");

-- CreateIndex
CREATE UNIQUE INDEX "RevisionEvent_idempotencyKey_key" ON "RevisionEvent"("idempotencyKey");

-- CreateIndex
CREATE INDEX "RevisionEvent_userId_createdAt_idx" ON "RevisionEvent"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "RevisionEvent_questionId_idx" ON "RevisionEvent"("questionId");

-- CreateIndex
CREATE INDEX "Mistake_userId_isResolved_category_idx" ON "Mistake"("userId", "isResolved", "category");

-- CreateIndex
CREATE INDEX "Mistake_userId_questionId_idx" ON "Mistake"("userId", "questionId");

-- CreateIndex
CREATE INDEX "MistakeOccurrence_mistakeId_occurredAt_idx" ON "MistakeOccurrence"("mistakeId", "occurredAt");

-- CreateIndex
CREATE INDEX "ConfidenceHistory_userId_questionId_createdAt_idx" ON "ConfidenceHistory"("userId", "questionId", "createdAt");

-- CreateIndex
CREATE INDEX "QuestionAttempt_userId_questionId_createdAt_idx" ON "QuestionAttempt"("userId", "questionId", "createdAt");

-- CreateIndex
CREATE INDEX "QuestionAttempt_userId_createdAt_idx" ON "QuestionAttempt"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "RevisionSchedule" ADD CONSTRAINT "RevisionSchedule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionSchedule" ADD CONSTRAINT "RevisionSchedule_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionEvent" ADD CONSTRAINT "RevisionEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionEvent" ADD CONSTRAINT "RevisionEvent_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionEvent" ADD CONSTRAINT "RevisionEvent_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "RevisionSchedule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mistake" ADD CONSTRAINT "Mistake_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mistake" ADD CONSTRAINT "Mistake_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MistakeOccurrence" ADD CONSTRAINT "MistakeOccurrence_mistakeId_fkey" FOREIGN KEY ("mistakeId") REFERENCES "Mistake"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MistakeOccurrence" ADD CONSTRAINT "MistakeOccurrence_revisionEventId_fkey" FOREIGN KEY ("revisionEventId") REFERENCES "RevisionEvent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConfidenceHistory" ADD CONSTRAINT "ConfidenceHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConfidenceHistory" ADD CONSTRAINT "ConfidenceHistory_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionAttempt" ADD CONSTRAINT "QuestionAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionAttempt" ADD CONSTRAINT "QuestionAttempt_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

