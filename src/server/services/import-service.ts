import { prisma } from "@/lib/prisma/client";
import {
  extractExternalProblemIdentity,
  normalizeEnumToken,
  slugify,
} from "@/lib/utils/slug";
import type { ImportQuestionItem, ImportSheetPayload } from "@/lib/validations/import";
import type { ImportSourceType } from "@prisma/client";

export interface DuplicateCheckResult {
  index: number;
  title: string;
  matchType: "EXTERNAL_ID" | "CANONICAL_URL" | "NONE";
  existingQuestionId: string | null;
  existingTitle: string | null;
  needsManualReview: boolean;
}

/**
 * Checks incoming questions against existing canonical records using:
 * 1. Trusted external problem ID
 * 2. Canonicalized problem URL
 * Never blindly merges based on title alone.
 */
export async function detectQuestionDuplicates(
  questions: ImportQuestionItem[]
): Promise<DuplicateCheckResult[]> {
  const identities = questions.map((q) =>
    extractExternalProblemIdentity(q.problemUrl)
  );

  const externalIds = identities
    .map((i) => i.externalId)
    .filter((v): v is string => Boolean(v));
  const canonicalUrls = identities
    .map((i) => i.canonicalUrl)
    .filter((v): v is string => Boolean(v));

  const existingQuestions = await prisma.question.findMany({
    where: {
      OR: [
        ...(externalIds.length > 0 ? [{ externalId: { in: externalIds } }] : []),
        ...(canonicalUrls.length > 0
          ? [{ canonicalUrl: { in: canonicalUrls } }]
          : []),
      ],
    },
    select: {
      id: true,
      title: true,
      externalId: true,
      canonicalUrl: true,
    },
  });

  const byExternalId = new Map(
    existingQuestions
      .filter((q) => q.externalId)
      .map((q) => [q.externalId!, q])
  );
  const byCanonicalUrl = new Map(
    existingQuestions
      .filter((q) => q.canonicalUrl)
      .map((q) => [q.canonicalUrl!, q])
  );

  return questions.map((q, index) => {
    const idInfo = identities[index]!;
    if (idInfo.externalId && byExternalId.has(idInfo.externalId)) {
      const match = byExternalId.get(idInfo.externalId)!;
      return {
        index,
        title: q.title,
        matchType: "EXTERNAL_ID",
        existingQuestionId: match.id,
        existingTitle: match.title,
        needsManualReview: false,
      };
    }

    if (idInfo.canonicalUrl && byCanonicalUrl.has(idInfo.canonicalUrl)) {
      const match = byCanonicalUrl.get(idInfo.canonicalUrl)!;
      return {
        index,
        title: q.title,
        matchType: "CANONICAL_URL",
        existingQuestionId: match.id,
        existingTitle: match.title,
        needsManualReview: false,
      };
    }

    return {
      index,
      title: q.title,
      matchType: "NONE",
      existingQuestionId: null,
      existingTitle: null,
      needsManualReview: !q.problemUrl,
    };
  });
}

export interface CommitImportOptions {
  actorId: string;
  payload: ImportSheetPayload;
  publishSheet: boolean;
  sourceType: ImportSourceType;
  existingSheetId?: string;
}

export interface CommitImportReport {
  importJobId: string;
  sheetId: string;
  sheetSlug: string;
  totalRows: number;
  createdQuestions: number;
  linkedExistingQuestions: number;
  failedRows: number;
}

/**
 * Transactional bulk import of a validated DSA Sheet JSON payload.
 * Resolves/creates Topics, Patterns, Companies, canonical Questions,
 * and QuestionSheet relationships safely with duplicate detection.
 */
export async function commitSheetImport(
  options: CommitImportOptions
): Promise<CommitImportReport> {
  const { actorId, payload, publishSheet, sourceType, existingSheetId } = options;

  const sheetSlugBase = slugify(payload.sheet.name) || "dsa-sheet";

  const result = await prisma.$transaction(
    async (tx) => {
      // 1. Create or update target Sheet
      let sheet;
      if (existingSheetId) {
        sheet = await tx.sheet.update({
          where: { id: existingSheetId },
          data: {
            name: payload.sheet.name,
            description: payload.sheet.description ?? null,
            isPublished: publishSheet,
          },
        });
      } else {
        const existingSlug = await tx.sheet.findUnique({
          where: { slug: sheetSlugBase },
          select: { id: true },
        });
        const finalSlug = existingSlug
          ? `${sheetSlugBase}-${Date.now().toString(36)}`
          : sheetSlugBase;

        sheet = await tx.sheet.create({
          data: {
            name: payload.sheet.name,
            slug: finalSlug,
            description: payload.sheet.description ?? null,
            isPublished: publishSheet,
            visibility: "PUBLIC",
          },
        });
      }

      // 2. Pre-resolve all unique Topics, Patterns, and Companies
      const topicNames = new Set<string>();
      const patternNames = new Set<string>();
      const companyNames = new Set<string>();

      for (const q of payload.questions) {
        q.topics.forEach((t) => topicNames.add(normalizeEnumToken(t)));
        q.patterns.forEach((p) => patternNames.add(normalizeEnumToken(p)));
        q.companies.forEach((c) => companyNames.add(normalizeEnumToken(c)));
      }

      const topicMap = new Map<string, string>();
      for (const name of topicNames) {
        if (!name) continue;
        const slug = slugify(name);
        if (!slug) continue;
        const rec = await tx.topic.upsert({
          where: { slug },
          update: {},
          create: { name, slug },
        });
        topicMap.set(name, rec.id);
      }

      const patternMap = new Map<string, string>();
      for (const name of patternNames) {
        if (!name) continue;
        const slug = slugify(name);
        if (!slug) continue;
        const rec = await tx.pattern.upsert({
          where: { slug },
          update: {},
          create: { name, slug },
        });
        patternMap.set(name, rec.id);
      }

      const companyMap = new Map<string, string>();
      for (const name of companyNames) {
        if (!name) continue;
        const slug = slugify(name);
        if (!slug) continue;
        const rec = await tx.company.upsert({
          where: { slug },
          update: {},
          create: { name, slug },
        });
        companyMap.set(name, rec.id);
      }

      let createdQuestions = 0;
      let linkedExistingQuestions = 0;

      // 3. Upsert canonical Questions and link to Sheet
      for (let i = 0; i < payload.questions.length; i++) {
        const item = payload.questions[i]!;
        const position = item.position ?? i + 1;
        const idInfo = extractExternalProblemIdentity(item.problemUrl);

        let existing = null;
        if (idInfo.externalId) {
          existing = await tx.question.findUnique({
            where: { externalId: idInfo.externalId },
          });
        }
        if (!existing && idInfo.canonicalUrl) {
          existing = await tx.question.findUnique({
            where: { canonicalUrl: idInfo.canonicalUrl },
          });
        }

        let questionId: string;
        if (existing) {
          questionId = existing.id;
          linkedExistingQuestions += 1;
        } else {
          const baseSlug = slugify(item.title) || `question-${i + 1}`;
          const slugTaken = await tx.question.findUnique({
            where: { slug: baseSlug },
            select: { id: true },
          });
          const uniqueSlug = slugTaken
            ? `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`
            : baseSlug;

          const created = await tx.question.create({
            data: {
              title: item.title,
              slug: uniqueSlug,
              description: item.description ?? null,
              difficulty: item.difficulty,
              problemUrl: item.problemUrl ?? null,
              canonicalUrl: idInfo.canonicalUrl,
              externalId: idInfo.externalId,
              externalPlatform: idInfo.externalPlatform,
            },
          });
          questionId = created.id;
          createdQuestions += 1;
        }

        // Link Question <-> Sheet preserving position
        await tx.questionSheet.upsert({
          where: {
            questionId_sheetId: { questionId, sheetId: sheet.id },
          },
          update: {
            position,
            sectionTitle: item.sectionTitle ?? null,
          },
          create: {
            questionId,
            sheetId: sheet.id,
            position,
            sectionTitle: item.sectionTitle ?? null,
          },
        });

        // Link Topics, Patterns, Companies
        for (const rawTopic of item.topics) {
          const topicId = topicMap.get(normalizeEnumToken(rawTopic));
          if (topicId) {
            await tx.questionTopic.upsert({
              where: { questionId_topicId: { questionId, topicId } },
              update: {},
              create: { questionId, topicId },
            });
          }
        }

        for (const rawPattern of item.patterns) {
          const patternId = patternMap.get(normalizeEnumToken(rawPattern));
          if (patternId) {
            await tx.questionPattern.upsert({
              where: { questionId_patternId: { questionId, patternId } },
              update: {},
              create: { questionId, patternId },
            });
          }
        }

        for (const rawCompany of item.companies) {
          const companyId = companyMap.get(normalizeEnumToken(rawCompany));
          if (companyId) {
            await tx.questionCompany.upsert({
              where: { questionId_companyId: { questionId, companyId } },
              update: {},
              create: {
                questionId,
                companyId,
                isVerifiedSource: false,
              },
            });
          }
        }
      }

      // 4. Record ImportJob
      const importJob = await tx.importJob.create({
        data: {
          createdById: actorId,
          targetSheetId: sheet.id,
          sourceType,
          status: "COMPLETED",
          totalFiles: sourceType === "EXCEL" ? 1 : 0,
          totalRows: payload.questions.length,
          importedRows: createdQuestions + linkedExistingQuestions,
          failedRows: 0,
          skippedRows: 0,
          completedAt: new Date(),
          summary: {
            createdQuestions,
            linkedExistingQuestions,
            sheetName: sheet.name,
            published: publishSheet,
          },
        },
      });

      return {
        importJobId: importJob.id,
        sheetId: sheet.id,
        sheetSlug: sheet.slug,
        totalRows: payload.questions.length,
        createdQuestions,
        linkedExistingQuestions,
        failedRows: 0,
      };
    },
    { maxWait: 10000, timeout: 30000 }
  );

  return result;
}
