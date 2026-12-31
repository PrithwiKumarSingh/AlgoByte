-- CreateTable
CREATE TABLE "PatternHandbook" (
    "id" TEXT NOT NULL,
    "patternId" TEXT,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "introduction" TEXT NOT NULL,
    "whatItSolves" TEXT NOT NULL,
    "whenToUse" TEXT NOT NULL,
    "whenNotToUse" TEXT NOT NULL,
    "recognitionSignals" TEXT NOT NULL,
    "commonProblemTypes" TEXT NOT NULL,
    "stepByStep" TEXT NOT NULL,
    "pseudocode" TEXT NOT NULL,
    "codeTemplates" JSONB NOT NULL DEFAULT '[]',
    "complexityNotes" TEXT NOT NULL,
    "commonMistakes" TEXT NOT NULL,
    "edgeCases" TEXT NOT NULL,
    "prerequisites" TEXT[],
    "relatedPatterns" TEXT[],
    "relatedQuestionIds" TEXT[],
    "richContent" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PatternHandbook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PatternHandbookProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "handbookId" TEXT NOT NULL,
    "isStudied" BOOLEAN NOT NULL DEFAULT false,
    "isBookmarked" BOOLEAN NOT NULL DEFAULT false,
    "privateNotes" TEXT,
    "studiedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PatternHandbookProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodeTemplate" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "language" "ProgrammingLanguage" NOT NULL DEFAULT 'PYTHON',
    "code" TEXT NOT NULL,
    "timeComplexity" TEXT,
    "spaceComplexity" TEXT,
    "usageExplanation" TEXT,
    "patternNames" TEXT[],
    "topicNames" TEXT[],
    "tags" TEXT[],
    "isFavorite" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CodeTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodeTemplateRevision" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "language" "ProgrammingLanguage" NOT NULL,
    "code" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodeTemplateRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlashcardDeck" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FlashcardDeck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Flashcard" (
    "id" TEXT NOT NULL,
    "deckId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "front" TEXT NOT NULL,
    "back" TEXT NOT NULL,
    "codeSnippet" TEXT,
    "questionId" TEXT,
    "patternId" TEXT,
    "difficulty" "Difficulty" NOT NULL DEFAULT 'MEDIUM',
    "nextReviewAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "intervalDays" INTEGER NOT NULL DEFAULT 1,
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Flashcard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlashcardReview" (
    "id" TEXT NOT NULL,
    "flashcardId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "nextInterval" INTEGER NOT NULL,
    "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FlashcardReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PersonalNote" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "plainText" TEXT,
    "questionId" TEXT,
    "patternId" TEXT,
    "topicId" TEXT,
    "tags" TEXT[],
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "isBookmarked" BOOLEAN NOT NULL DEFAULT false,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PersonalNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PersonalTag" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "color" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PersonalTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PersonalTagLink" (
    "id" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PersonalTagLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PatternHandbook_slug_key" ON "PatternHandbook"("slug");

-- CreateIndex
CREATE INDEX "PatternHandbook_isPublished_isArchived_sortOrder_idx" ON "PatternHandbook"("isPublished", "isArchived", "sortOrder");

-- CreateIndex
CREATE INDEX "PatternHandbook_slug_idx" ON "PatternHandbook"("slug");

-- CreateIndex
CREATE INDEX "PatternHandbookProgress_userId_idx" ON "PatternHandbookProgress"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PatternHandbookProgress_userId_handbookId_key" ON "PatternHandbookProgress"("userId", "handbookId");

-- CreateIndex
CREATE INDEX "CodeTemplate_userId_isFavorite_idx" ON "CodeTemplate"("userId", "isFavorite");

-- CreateIndex
CREATE INDEX "CodeTemplate_userId_updatedAt_idx" ON "CodeTemplate"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "CodeTemplateRevision_templateId_createdAt_idx" ON "CodeTemplateRevision"("templateId", "createdAt");

-- CreateIndex
CREATE INDEX "FlashcardDeck_userId_idx" ON "FlashcardDeck"("userId");

-- CreateIndex
CREATE INDEX "Flashcard_userId_deckId_nextReviewAt_idx" ON "Flashcard"("userId", "deckId", "nextReviewAt");

-- CreateIndex
CREATE INDEX "FlashcardReview_userId_reviewedAt_idx" ON "FlashcardReview"("userId", "reviewedAt");

-- CreateIndex
CREATE INDEX "PersonalNote_userId_isArchived_isPinned_updatedAt_idx" ON "PersonalNote"("userId", "isArchived", "isPinned", "updatedAt");

-- CreateIndex
CREATE INDEX "PersonalTag_userId_idx" ON "PersonalTag"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PersonalTag_userId_normalizedName_key" ON "PersonalTag"("userId", "normalizedName");

-- CreateIndex
CREATE INDEX "PersonalTagLink_entityType_entityId_idx" ON "PersonalTagLink"("entityType", "entityId");

-- CreateIndex
CREATE UNIQUE INDEX "PersonalTagLink_tagId_entityType_entityId_key" ON "PersonalTagLink"("tagId", "entityType", "entityId");

-- AddForeignKey
ALTER TABLE "PatternHandbookProgress" ADD CONSTRAINT "PatternHandbookProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PatternHandbookProgress" ADD CONSTRAINT "PatternHandbookProgress_handbookId_fkey" FOREIGN KEY ("handbookId") REFERENCES "PatternHandbook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodeTemplate" ADD CONSTRAINT "CodeTemplate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodeTemplateRevision" ADD CONSTRAINT "CodeTemplateRevision_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "CodeTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashcardDeck" ADD CONSTRAINT "FlashcardDeck_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flashcard" ADD CONSTRAINT "Flashcard_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "FlashcardDeck"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flashcard" ADD CONSTRAINT "Flashcard_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashcardReview" ADD CONSTRAINT "FlashcardReview_flashcardId_fkey" FOREIGN KEY ("flashcardId") REFERENCES "Flashcard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashcardReview" ADD CONSTRAINT "FlashcardReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalNote" ADD CONSTRAINT "PersonalNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalTag" ADD CONSTRAINT "PersonalTag_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalTagLink" ADD CONSTRAINT "PersonalTagLink_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "PersonalTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

