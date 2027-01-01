import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

    if (q.length < 2) {
      return ok({
        questions: [],
        sheets: [],
        patterns: [],
        templates: [],
        mistakes: [],
        notes: [],
      });
    }

    // All private entities strictly scoped to user.id
    const [questions, sheets, patterns, templates, mistakes, notes] =
      await Promise.all([
        prisma.question.findMany({
          where: { title: { contains: q, mode: "insensitive" } },
          select: { id: true, title: true, slug: true, difficulty: true },
          take: 8,
        }),
        prisma.sheet.findMany({
          where: {
            isArchived: false,
            name: { contains: q, mode: "insensitive" },
            OR: [{ isPublished: true }, { ownerId: user.id }],
          },
          select: { id: true, name: true, slug: true, isCustom: true },
          take: 6,
        }),
        prisma.pattern.findMany({
          where: { name: { contains: q, mode: "insensitive" } },
          select: { id: true, name: true, slug: true },
          take: 6,
        }),
        prisma.codeTemplate.findMany({
          where: {
            userId: user.id,
            title: { contains: q, mode: "insensitive" },
          },
          select: { id: true, title: true, language: true },
          take: 6,
        }),
        prisma.mistake.findMany({
          where: {
            userId: user.id,
            title: { contains: q, mode: "insensitive" },
          },
          select: {
            id: true,
            title: true,
            question: { select: { slug: true } },
          },
          take: 6,
        }),
        prisma.personalNote.findMany({
          where: {
            userId: user.id,
            isArchived: false,
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { plainText: { contains: q, mode: "insensitive" } },
            ],
          },
          select: { id: true, title: true },
          take: 6,
        }),
      ]);

    return ok({
      questions,
      sheets,
      patterns,
      templates,
      mistakes,
      notes,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
