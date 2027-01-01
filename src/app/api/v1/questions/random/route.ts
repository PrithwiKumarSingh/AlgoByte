import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { handleApiError, ok } from "@/lib/utils/api-response";
import type { Difficulty, Prisma, QuestionStatus } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const sp = req.nextUrl.searchParams;

    const sheetSlug = sp.get("sheetSlug") || undefined;
    const difficulty = (sp.get("difficulty") as Difficulty) || undefined;
    const patternSlug = sp.get("patternSlug") || undefined;
    const topicSlug = sp.get("topicSlug") || undefined;
    const companySlug = sp.get("companySlug") || undefined;
    const status = (sp.get("status") as QuestionStatus) || undefined;
    const excludeIds = (sp.get("excludeIds") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const where: Prisma.QuestionWhereInput = {};
    if (difficulty) where.difficulty = difficulty;
    if (sheetSlug) {
      where.sheets = { some: { sheet: { slug: sheetSlug } } };
    }
    if (patternSlug) {
      where.patterns = { some: { pattern: { slug: patternSlug } } };
    }
    if (topicSlug) {
      where.topics = { some: { topic: { slug: topicSlug } } };
    }
    if (companySlug) {
      where.companies = { some: { company: { slug: companySlug } } };
    }
    if (status) {
      if (status === "NOT_STARTED") {
        where.OR = [
          { progress: { none: { userId: user.id } } },
          { progress: { some: { userId: user.id, status: "NOT_STARTED" } } },
        ];
      } else {
        where.progress = { some: { userId: user.id, status } };
      }
    }

    const candidates = await prisma.question.findMany({
      where,
      select: { id: true },
    });

    if (candidates.length === 0) {
      return ok({ question: null, totalMatching: 0 });
    }

    const excludeSet = new Set(excludeIds);
    const filtered = candidates.filter((c) => !excludeSet.has(c.id));
    const pool = filtered.length > 0 ? filtered : candidates;
    const chosenId = pool[Math.floor(Math.random() * pool.length)]!.id;

    const question = await prisma.question.findUnique({
      where: { id: chosenId },
      include: {
        patterns: { include: { pattern: true } },
        topics: { include: { topic: true } },
        bookmarks: { where: { userId: user.id }, take: 1 },
        progress: { where: { userId: user.id }, take: 1 },
      },
    });

    return ok({
      totalMatching: candidates.length,
      question: question
        ? {
            id: question.id,
            title: question.title,
            slug: question.slug,
            difficulty: question.difficulty,
            problemUrl: question.problemUrl,
            patterns: question.patterns.map((p) => p.pattern),
            topics: question.topics.map((t) => t.topic),
            isBookmarked: question.bookmarks.length > 0,
            status: question.progress[0]?.status ?? "NOT_STARTED",
          }
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
