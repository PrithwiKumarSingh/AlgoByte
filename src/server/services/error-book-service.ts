import { prisma } from "@/lib/prisma/client";
import { AppError } from "@/lib/utils/api-response";
import type {
  Difficulty,
  MistakeCategory,
  MistakeSeverity,
  Prisma,
} from "@prisma/client";

export async function listMistakesForUser(
  userId: string,
  filters?: {
    search?: string;
    questionId?: string;
    category?: MistakeCategory;
    patternSlug?: string;
    difficulty?: Difficulty;
    isResolved?: boolean;
    bookmarked?: boolean;
  }
) {
  const where: Prisma.MistakeWhereInput = { userId };

  if (filters?.questionId) where.questionId = filters.questionId;
  if (filters?.category) where.category = filters.category;
  if (filters?.isResolved !== undefined) where.isResolved = filters.isResolved;
  if (filters?.bookmarked !== undefined) where.isBookmarked = filters.bookmarked;
  if (filters?.search) {
    where.OR = [
      { title: { contains: filters.search, mode: "insensitive" } },
      { learning: { contains: filters.search, mode: "insensitive" } },
      { whatWentWrong: { contains: filters.search, mode: "insensitive" } },
    ];
  }
  if (filters?.difficulty || filters?.patternSlug) {
    where.question = {
      ...(filters.difficulty ? { difficulty: filters.difficulty } : {}),
      ...(filters.patternSlug
        ? { patterns: { some: { pattern: { slug: filters.patternSlug } } } }
        : {}),
    };
  }

  const mistakes = await prisma.mistake.findMany({
    where,
    include: {
      question: {
        select: {
          id: true,
          title: true,
          slug: true,
          difficulty: true,
          patterns: { include: { pattern: { select: { name: true, slug: true } } } },
        },
      },
      occurrences: {
        orderBy: { occurredAt: "desc" },
        take: 5,
      },
    },
    orderBy: [{ isResolved: "asc" }, { updatedAt: "desc" }],
  });

  const categoryCounts = new Map<MistakeCategory, number>();
  let unresolvedCount = 0;
  for (const m of mistakes) {
    if (!m.isResolved) unresolvedCount += 1;
    categoryCounts.set(m.category, (categoryCounts.get(m.category) ?? 0) + m.occurrenceCount);
  }

  return {
    mistakes,
    summary: {
      total: mistakes.length,
      unresolvedCount,
      recurringCategories: Array.from(categoryCounts.entries())
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count),
    },
  };
}

export async function upsertMistakeForUser(
  userId: string,
  input: {
    id?: string;
    questionId: string;
    title: string;
    category: MistakeCategory;
    customCategory?: string | null;
    incorrectApproach: string;
    whatWentWrong: string;
    correctApproach: string;
    learning: string;
    codeSnippet?: string | null;
    failingTestCase?: string | null;
    severity: MistakeSeverity;
  }
) {
  const question = await prisma.question.findUnique({
    where: { id: input.questionId },
    select: { id: true },
  });
  if (!question) {
    throw new AppError("Question not found", 404, "NOT_FOUND");
  }

  if (input.id) {
    const existing = await prisma.mistake.findUnique({ where: { id: input.id } });
    if (!existing || existing.userId !== userId) {
      throw new AppError("Mistake entry not found", 404, "NOT_FOUND");
    }

    return prisma.mistake.update({
      where: { id: existing.id },
      data: {
        title: input.title,
        category: input.category,
        customCategory: input.customCategory ?? null,
        incorrectApproach: input.incorrectApproach,
        whatWentWrong: input.whatWentWrong,
        correctApproach: input.correctApproach,
        learning: input.learning,
        codeSnippet: input.codeSnippet ?? null,
        failingTestCase: input.failingTestCase ?? null,
        severity: input.severity,
      },
    });
  }

  return prisma.$transaction(async (tx) => {
    const created = await tx.mistake.create({
      data: {
        userId,
        questionId: input.questionId,
        title: input.title,
        category: input.category,
        customCategory: input.customCategory ?? null,
        incorrectApproach: input.incorrectApproach,
        whatWentWrong: input.whatWentWrong,
        correctApproach: input.correctApproach,
        learning: input.learning,
        codeSnippet: input.codeSnippet ?? null,
        failingTestCase: input.failingTestCase ?? null,
        severity: input.severity,
      },
    });

    await tx.mistakeOccurrence.create({
      data: { mistakeId: created.id, notes: "Initial mistake recorded" },
    });

    return created;
  });
}

export async function patchMistakeForUser(
  userId: string,
  mistakeId: string,
  patch: {
    isResolved?: boolean;
    isBookmarked?: boolean;
    recordOccurrence?: boolean;
    occurrenceNotes?: string | null;
    revisionEventId?: string;
  }
) {
  const existing = await prisma.mistake.findUnique({ where: { id: mistakeId } });
  if (!existing || existing.userId !== userId) {
    throw new AppError("Mistake entry not found", 404, "NOT_FOUND");
  }

  return prisma.$transaction(async (tx) => {
    if (patch.recordOccurrence) {
      await tx.mistakeOccurrence.create({
        data: {
          mistakeId,
          revisionEventId: patch.revisionEventId ?? null,
          notes: patch.occurrenceNotes ?? null,
        },
      });
    }

    return tx.mistake.update({
      where: { id: mistakeId },
      data: {
        ...(patch.isResolved !== undefined
          ? {
              isResolved: patch.isResolved,
              resolvedAt: patch.isResolved ? new Date() : null,
            }
          : {}),
        ...(patch.isBookmarked !== undefined
          ? { isBookmarked: patch.isBookmarked }
          : {}),
        ...(patch.recordOccurrence
          ? { occurrenceCount: { increment: 1 } }
          : {}),
      },
    });
  });
}

export async function deleteMistakeForUser(userId: string, mistakeId: string) {
  const existing = await prisma.mistake.findUnique({ where: { id: mistakeId } });
  if (!existing || existing.userId !== userId) {
    throw new AppError("Mistake entry not found", 404, "NOT_FOUND");
  }
  await prisma.mistake.delete({ where: { id: mistakeId } });
  return { deleted: true };
}
