-- AlterTable
ALTER TABLE "Sheet" ADD COLUMN     "isCustom" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "ownerId" TEXT,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "SheetVersion" (
    "id" TEXT NOT NULL,
    "sheetId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "changeSummary" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SheetVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyPrepList" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "interviewDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyPrepList_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SheetVersion_sheetId_createdAt_idx" ON "SheetVersion"("sheetId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SheetVersion_sheetId_versionNumber_key" ON "SheetVersion"("sheetId", "versionNumber");

-- CreateIndex
CREATE INDEX "CompanyPrepList_userId_idx" ON "CompanyPrepList"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyPrepList_userId_companyId_key" ON "CompanyPrepList"("userId", "companyId");

-- CreateIndex
CREATE INDEX "Sheet_ownerId_isCustom_idx" ON "Sheet"("ownerId", "isCustom");

-- AddForeignKey
ALTER TABLE "Sheet" ADD CONSTRAINT "Sheet_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SheetVersion" ADD CONSTRAINT "SheetVersion_sheetId_fkey" FOREIGN KEY ("sheetId") REFERENCES "Sheet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyPrepList" ADD CONSTRAINT "CompanyPrepList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

