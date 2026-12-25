import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { handleApiError, ok } from "@/lib/utils/api-response";
import type { Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const patternSlug = req.nextUrl.searchParams.get("patternSlug")?.trim() || undefined;
    const excludeId = req.nextUrl.searchParams.get("excludeId")?.trim() || undefined;

    const where: Prisma.QuestionWhereInput = {
      progress: {
        some: {
          userId: user.id,
          status: { in: ["SOLVED", "NEEDS_REVISION", "MASTERED"] },
        },
      },
      ...(patternSlug
        ? {
            patterns: {
              some: { pattern: { slug: patternSlug } },
            },
          }
        : {}),
    };

    const matching = await prisma.question.findMany({
      where,
      select: {
        id: true,
        title: true,
        slug: true,
        difficulty: true,
        problemUrl: true,
        patterns: { include: { pattern: { select: { id: true, name: true, slug: true } } } },
        progress: {
          where: { userId: user.id },
          select: { status: true, revisionCount: true, lastRevisedAt: true },
          take: 1,
        },
      },
    });

    if (matching.length === 0) {
      return ok({ question: null, totalMatching: 0 });
    }

    const pool =
      excludeId && matching.length > 1
        ? matching.filter((q) => q.id !== excludeId)
        : matching;

    const picked = pool[Math.floor(Math.random() * pool.length)]!;

    return ok({
      totalMatching: matching.length,
      question: {
        id: picked.id,
        title: picked.title,
        slug: picked.slug,
        difficulty: picked.difficulty,
        problemUrl: picked.problemUrl,
        patterns: picked.patterns.map((p) => p.pattern),
        status: picked.progress[0]?.status ?? "SOLVED",
        revisionCount: picked.progress[0]?.revisionCount ?? 0,
        lastRevisedAt: picked.progress[0]?.lastRevisedAt ?? null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
