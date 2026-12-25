import { prisma } from "@/lib/prisma/client";
import type { Difficulty, Prisma, QuestionStatus } from "@prisma/client";

export interface QuestionListParams {
  userId: string;
  search?: string;
  sheetSlug?: string;
  difficulty?: Difficulty;
  patternSlug?: string;
  topicSlug?: string;
  companySlug?: string;
  status?: QuestionStatus;
  bookmarked?: boolean;
  sortBy?: "position" | "difficulty" | "title" | "status";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export async function listQuestionsForUser(params: QuestionListParams) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 25));
  const skip = (page - 1) * pageSize;

  const where: Prisma.QuestionWhereInput = {};

  if (params.search) {
    where.title = { contains: params.search, mode: "insensitive" };
  }
  if (params.difficulty) {
    where.difficulty = params.difficulty;
  }
  if (params.sheetSlug) {
    where.sheets = {
      some: {
        sheet: {
          slug: params.sheetSlug,
          isPublished: true,
          isArchived: false,
        },
      },
    };
  }
  if (params.patternSlug) {
    where.patterns = { some: { pattern: { slug: params.patternSlug } } };
  }
  if (params.topicSlug) {
    where.topics = { some: { topic: { slug: params.topicSlug } } };
  }
  if (params.companySlug) {
    where.companies = { some: { company: { slug: params.companySlug } } };
  }
  if (params.bookmarked === true) {
    where.bookmarks = { some: { userId: params.userId } };
  }
  if (params.status) {
    if (params.status === "NOT_STARTED") {
      where.OR = [
        { progress: { none: { userId: params.userId } } },
        { progress: { some: { userId: params.userId, status: "NOT_STARTED" } } },
      ];
    } else {
      where.progress = {
        some: { userId: params.userId, status: params.status },
      };
    }
  }

  let orderBy: Prisma.QuestionOrderByWithRelationInput = { createdAt: "desc" };
  if (params.sortBy === "title") {
    orderBy = { title: params.sortOrder ?? "asc" };
  } else if (params.sortBy === "difficulty") {
    orderBy = { difficulty: params.sortOrder ?? "asc" };
  }

  const [total, rows] = await Promise.all([
    prisma.question.count({ where }),
    prisma.question.findMany({
      where,
      orderBy,
      skip,
      take: pageSize,
      include: {
        topics: { include: { topic: true } },
        patterns: { include: { pattern: true } },
        companies: { include: { company: true } },
        sheets: {
          where: params.sheetSlug
            ? { sheet: { slug: params.sheetSlug } }
            : { sheet: { isPublished: true, isArchived: false } },
          select: {
            position: true,
            sectionTitle: true,
            sheet: { select: { id: true, name: true, slug: true } },
          },
        },
        progress: {
          where: { userId: params.userId },
          take: 1,
        },
        bookmarks: {
          where: { userId: params.userId },
          select: { id: true },
          take: 1,
        },
        _count: {
          select: {
            solutions: { where: { userId: params.userId } },
          },
        },
      },
    }),
  ]);

  const items = rows.map((q) => ({
    id: q.id,
    title: q.title,
    slug: q.slug,
    difficulty: q.difficulty,
    problemUrl: q.problemUrl,
    topics: q.topics.map((t) => t.topic),
    patterns: q.patterns.map((p) => p.pattern),
    companies: q.companies.map((c) => c.company),
    sheets: q.sheets.map((s) => ({
      ...s.sheet,
      position: s.position,
      sectionTitle: s.sectionTitle,
    })),
    status: (q.progress[0]?.status ?? "NOT_STARTED") as QuestionStatus,
    confidenceLevel: q.progress[0]?.confidenceLevel ?? null,
    revisionCount: q.progress[0]?.revisionCount ?? 0,
    lastRevisedAt: q.progress[0]?.lastRevisedAt ?? null,
    isBookmarked: q.bookmarks.length > 0,
    solutionCount: q._count.solutions,
  }));

  // If sorting by sheet position when a sheetSlug is active, sort by that sheet's position
  if (params.sortBy === "position" && params.sheetSlug) {
    const dir = params.sortOrder === "desc" ? -1 : 1;
    items.sort((a, b) => {
      const posA = a.sheets[0]?.position ?? Number.MAX_SAFE_INTEGER;
      const posB = b.sheets[0]?.position ?? Number.MAX_SAFE_INTEGER;
      return (posA - posB) * dir;
    });
  } else if (params.sortBy === "status") {
    const dir = params.sortOrder === "desc" ? -1 : 1;
    items.sort((a, b) => a.status.localeCompare(b.status) * dir);
  }

  return {
    items,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function getQuestionWorkspace(slug: string, userId: string) {
  const question = await prisma.question.findUnique({
    where: { slug },
    include: {
      topics: { include: { topic: true } },
      patterns: { include: { pattern: true } },
      companies: { include: { company: true } },
      sheets: {
        where: { sheet: { isPublished: true, isArchived: false } },
        select: {
          position: true,
          sectionTitle: true,
          sheet: { select: { id: true, name: true, slug: true } },
        },
      },
      progress: { where: { userId }, take: 1 },
      bookmarks: { where: { userId }, take: 1 },
      solutions: {
        where: { userId },
        orderBy: [{ isPrimary: "desc" }, { updatedAt: "desc" }],
      },
      notes: { where: { userId }, take: 1 },
    },
  });

  if (!question) return null;

  return {
    id: question.id,
    title: question.title,
    slug: question.slug,
    description: question.description,
    difficulty: question.difficulty,
    problemUrl: question.problemUrl,
    topics: question.topics.map((t) => t.topic),
    patterns: question.patterns.map((p) => p.pattern),
    companies: question.companies.map((c) => c.company),
    sheets: question.sheets.map((s) => ({
      ...s.sheet,
      position: s.position,
      sectionTitle: s.sectionTitle,
    })),
    progress: question.progress[0] ?? {
      status: "NOT_STARTED" as QuestionStatus,
      confidenceLevel: null,
      firstAttemptedAt: null,
      solvedAt: null,
      revisionCount: 0,
      lastRevisedAt: null,
    },
    isBookmarked: question.bookmarks.length > 0,
    solutions: question.solutions,
    note: question.notes[0] ?? null,
  };
}
