-- CreateEnum
CREATE TYPE "PlanStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "PlanTaskType" AS ENUM ('NEW_QUESTION', 'REVISION', 'CUSTOM', 'MOCK_INTERVIEW');

-- CreateEnum
CREATE TYPE "PlanTaskStatus" AS ENUM ('PENDING', 'COMPLETED', 'SKIPPED', 'RESCHEDULED');

-- CreateEnum
CREATE TYPE "GoalType" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM_DEADLINE', 'SHEET_COMPLETION', 'PATTERN_COMPLETION', 'DIFFICULTY_TARGET');

-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "PreparationPlan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'Interview Prep Plan',
    "startDate" TIMESTAMP(3) NOT NULL,
    "targetDate" TIMESTAMP(3) NOT NULL,
    "interviewDate" TIMESTAMP(3),
    "selectedSheetIds" TEXT[],
    "dailyStudyMinutes" INTEGER NOT NULL DEFAULT 90,
    "dailyNewTarget" INTEGER NOT NULL DEFAULT 2,
    "dailyRevisionTarget" INTEGER NOT NULL DEFAULT 2,
    "preferredDays" INTEGER[],
    "restDays" INTEGER[],
    "difficultyOrder" TEXT[],
    "patternPriorities" TEXT[],
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "status" "PlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PreparationPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PreparationTask" (
    "id" TEXT NOT NULL,
    "planId" TEXT,
    "userId" TEXT NOT NULL,
    "questionId" TEXT,
    "title" TEXT NOT NULL,
    "taskType" "PlanTaskType" NOT NULL DEFAULT 'NEW_QUESTION',
    "scheduledDate" TIMESTAMP(3) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "estimatedMinutes" INTEGER NOT NULL DEFAULT 30,
    "status" "PlanTaskStatus" NOT NULL DEFAULT 'PENDING',
    "completedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PreparationTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PreparationGoal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "goalType" "GoalType" NOT NULL,
    "targetCount" INTEGER NOT NULL,
    "targetSheetId" TEXT,
    "targetPatternId" TEXT,
    "targetDifficulty" "Difficulty",
    "daysPerWeek" INTEGER,
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadline" TIMESTAMP(3),
    "status" "GoalStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PreparationGoal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PreparationPlan_userId_status_idx" ON "PreparationPlan"("userId", "status");

-- CreateIndex
CREATE INDEX "PreparationTask_userId_scheduledDate_status_idx" ON "PreparationTask"("userId", "scheduledDate", "status");

-- CreateIndex
CREATE INDEX "PreparationTask_planId_scheduledDate_idx" ON "PreparationTask"("planId", "scheduledDate");

-- CreateIndex
CREATE INDEX "PreparationGoal_userId_status_idx" ON "PreparationGoal"("userId", "status");

-- AddForeignKey
ALTER TABLE "PreparationPlan" ADD CONSTRAINT "PreparationPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreparationTask" ADD CONSTRAINT "PreparationTask_planId_fkey" FOREIGN KEY ("planId") REFERENCES "PreparationPlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreparationTask" ADD CONSTRAINT "PreparationTask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreparationTask" ADD CONSTRAINT "PreparationTask_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreparationGoal" ADD CONSTRAINT "PreparationGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

