-- AlterTable
ALTER TABLE "Solution" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "SolutionRevision" ADD COLUMN     "checkpointName" TEXT,
ADD COLUMN     "isCheckpoint" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "QuestionNote" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "QuestionTimer" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastResumedAt" TIMESTAMP(3),
    "accumulatedSeconds" INTEGER NOT NULL DEFAULT 0,
    "isRunning" BOOLEAN NOT NULL DEFAULT false,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuestionTimer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PersonalTestCase" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "input" TEXT NOT NULL,
    "expectedOutput" TEXT NOT NULL,
    "explanation" TEXT,
    "edgeCaseCategory" TEXT NOT NULL DEFAULT 'EDGE_CASE',
    "mistakeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PersonalTestCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "defaultLanguage" "ProgrammingLanguage" NOT NULL DEFAULT 'PYTHON',
    "editorTheme" TEXT NOT NULL DEFAULT 'auto',
    "editorFontSize" INTEGER NOT NULL DEFAULT 13,
    "editorFontFamily" TEXT NOT NULL DEFAULT 'JetBrains Mono',
    "editorTabSize" INTEGER NOT NULL DEFAULT 2,
    "editorWordWrap" BOOLEAN NOT NULL DEFAULT true,
    "editorMinimap" BOOLEAN NOT NULL DEFAULT false,
    "editorLineNumbers" BOOLEAN NOT NULL DEFAULT true,
    "autoSaveEnabled" BOOLEAN NOT NULL DEFAULT true,
    "focusLayout" TEXT NOT NULL DEFAULT 'split',
    "shortcutsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "dailyNewTarget" INTEGER NOT NULL DEFAULT 2,
    "dailyRevisionTarget" INTEGER NOT NULL DEFAULT 2,
    "preferredStudyDays" INTEGER[] DEFAULT ARRAY[1, 2, 3, 4, 5]::INTEGER[],
    "notificationPrefs" JSONB NOT NULL DEFAULT '{}',
    "privacyPrefs" JSONB NOT NULL DEFAULT '{}',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "QuestionTimer_userId_isRunning_idx" ON "QuestionTimer"("userId", "isRunning");

-- CreateIndex
CREATE UNIQUE INDEX "QuestionTimer_userId_questionId_key" ON "QuestionTimer"("userId", "questionId");

-- CreateIndex
CREATE INDEX "PersonalTestCase_userId_questionId_idx" ON "PersonalTestCase"("userId", "questionId");

-- CreateIndex
CREATE UNIQUE INDEX "UserPreference_userId_key" ON "UserPreference"("userId");

-- AddForeignKey
ALTER TABLE "QuestionTimer" ADD CONSTRAINT "QuestionTimer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionTimer" ADD CONSTRAINT "QuestionTimer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalTestCase" ADD CONSTRAINT "PersonalTestCase_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalTestCase" ADD CONSTRAINT "PersonalTestCase_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

