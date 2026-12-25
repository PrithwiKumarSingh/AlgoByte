import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { QuestionNoteSaveSchema } from "@/lib/validations/question";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import type { Prisma } from "@prisma/client";

export async function PUT(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const rl = checkRateLimit(`notes:${user.id}`, 90, 60_000);
    if (!rl.allowed) {
      throw new AppError("Too many note save requests", 429, "RATE_LIMITED");
    }

    const body = await req.json();
    const parsed = QuestionNoteSaveSchema.parse(body);

    const question = await prisma.question.findUnique({
      where: { id: parsed.questionId },
      select: { id: true },
    });
    if (!question) {
      throw new AppError("Question not found", 404, "NOT_FOUND");
    }

    const note = await prisma.questionNote.upsert({
      where: {
        userId_questionId: {
          userId: user.id,
          questionId: parsed.questionId,
        },
      },
      update: {
        content: parsed.content as unknown as Prisma.InputJsonValue,
        plainText: parsed.plainText ?? null,
      },
      create: {
        userId: user.id,
        questionId: parsed.questionId,
        content: parsed.content as unknown as Prisma.InputJsonValue,
        plainText: parsed.plainText ?? null,
      },
    });

    return ok({ note });
  } catch (error) {
    return handleApiError(error);
  }
}
