import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const BookmarkSchema = z.object({ questionId: z.string().min(1) });

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const { questionId } = BookmarkSchema.parse(await req.json());

    const question = await prisma.question.findUnique({
      where: { id: questionId },
      select: { id: true },
    });
    if (!question) {
      throw new AppError("Question not found", 404, "NOT_FOUND");
    }

    const existing = await prisma.bookmark.findUnique({
      where: { userId_questionId: { userId: user.id, questionId } },
    });

    if (existing) {
      await prisma.bookmark.delete({ where: { id: existing.id } });
      return ok({ bookmarked: false });
    }

    await prisma.bookmark.create({
      data: { userId: user.id, questionId },
    });

    await prisma.userActivity.create({
      data: {
        userId: user.id,
        questionId,
        activityType: "BOOKMARK_TOGGLED",
        metadata: { bookmarked: true },
      },
    });

    return ok({ bookmarked: true });
  } catch (error) {
    return handleApiError(error);
  }
}
