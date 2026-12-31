import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { PersonalNoteUpsertSchema } from "@/lib/validations/knowledge";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import type { Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const search = req.nextUrl.searchParams.get("search")?.trim();

    const [questionNotes, personalNotes] = await Promise.all([
      prisma.questionNote.findMany({
        where: {
          userId: user.id,
          ...(search
            ? {
                OR: [
                  { plainText: { contains: search, mode: "insensitive" } },
                  {
                    question: {
                      title: { contains: search, mode: "insensitive" },
                    },
                  },
                ],
              }
            : {}),
        },
        include: {
          question: {
            select: {
              id: true,
              title: true,
              slug: true,
              difficulty: true,
              patterns: { include: { pattern: { select: { name: true } } } },
              topics: { include: { topic: { select: { name: true } } } },
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.personalNote.findMany({
        where: {
          userId: user.id,
          isArchived: false,
          ...(search
            ? {
                OR: [
                  { title: { contains: search, mode: "insensitive" } },
                  { plainText: { contains: search, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
      }),
    ]);

    return ok({ questionNotes, personalNotes });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = PersonalNoteUpsertSchema.parse(await req.json());

    if (body.id) {
      const existing = await prisma.personalNote.findUnique({
        where: { id: body.id },
      });
      if (!existing || existing.userId !== user.id) {
        throw new AppError("Note not found", 404, "NOT_FOUND");
      }
      const note = await prisma.personalNote.update({
        where: { id: existing.id },
        data: {
          title: body.title,
          content: body.content as unknown as Prisma.InputJsonValue,
          plainText: body.plainText ?? null,
          tags: body.tags,
        },
      });
      return ok({ note });
    }

    const note = await prisma.personalNote.create({
      data: {
        userId: user.id,
        title: body.title,
        content: body.content as unknown as Prisma.InputJsonValue,
        plainText: body.plainText ?? null,
        questionId: body.questionId ?? null,
        patternId: body.patternId ?? null,
        topicId: body.topicId ?? null,
        tags: body.tags,
      },
    });
    return ok({ note }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = z
      .object({
        id: z.string().min(1),
        isPinned: z.boolean().optional(),
        isBookmarked: z.boolean().optional(),
        isArchived: z.boolean().optional(),
      })
      .parse(await req.json());

    const existing = await prisma.personalNote.findUnique({
      where: { id: body.id },
    });
    if (!existing || existing.userId !== user.id) {
      throw new AppError("Note not found", 404, "NOT_FOUND");
    }

    const note = await prisma.personalNote.update({
      where: { id: body.id },
      data: {
        ...(body.isPinned !== undefined ? { isPinned: body.isPinned } : {}),
        ...(body.isBookmarked !== undefined
          ? { isBookmarked: body.isBookmarked }
          : {}),
        ...(body.isArchived !== undefined ? { isArchived: body.isArchived } : {}),
      },
    });
    return ok({ note });
  } catch (error) {
    return handleApiError(error);
  }
}
