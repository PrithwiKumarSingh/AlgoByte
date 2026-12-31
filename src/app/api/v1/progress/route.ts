import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { ProgressUpdateSchema } from "@/lib/validations/question";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import { checkRateLimit } from "@/lib/utils/rate-limit";

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const rl = checkRateLimit(`progress:${user.id}`, 60, 60_000);
    if (!rl.allowed) {
      throw new AppError("Too many requests", 429, "RATE_LIMITED");
    }

    const body = await req.json();
    const parsed = ProgressUpdateSchema.parse(body);

    const question = await prisma.question.findUnique({
      where: { id: parsed.questionId },
      select: { id: true },
    });
    if (!question) {
      throw new AppError("Question not found", 404, "NOT_FOUND");
    }

    const existing = await prisma.userProgress.findUnique({
      where: { userId_questionId: { userId: user.id, questionId: parsed.questionId } },
    });

    const now = new Date();
    const isSolved =
      parsed.status === "SOLVED" || parsed.status === "MASTERED";

    const updated = await prisma.userProgress.upsert({
      where: { userId_questionId: { userId: user.id, questionId: parsed.questionId } },
      update: {
        status: parsed.status,
        confidenceLevel:
          parsed.confidenceLevel !== undefined
            ? parsed.confidenceLevel
            : existing?.confidenceLevel ?? null,
        firstAttemptedAt:
          existing?.firstAttemptedAt ??
          (parsed.status !== "NOT_STARTED" ? now : null),
        solvedAt: existing?.solvedAt ?? (isSolved ? now : null),
        revisionCount: parsed.markRevised
          ? (existing?.revisionCount ?? 0) + 1
          : existing?.revisionCount ?? 0,
        lastRevisedAt: parsed.markRevised
          ? now
          : existing?.lastRevisedAt ?? null,
      },
      create: {
        userId: user.id,
        questionId: parsed.questionId,
        status: parsed.status,
        confidenceLevel: parsed.confidenceLevel ?? null,
        firstAttemptedAt: parsed.status !== "NOT_STARTED" ? now : null,
        solvedAt: isSolved ? now : null,
        revisionCount: parsed.markRevised ? 1 : 0,
        lastRevisedAt: parsed.markRevised ? now : null,
      },
    });

    await prisma.userActivity.create({
      data: {
        userId: user.id,
        questionId: parsed.questionId,
        activityType: parsed.markRevised ? "REVISION_COMPLETED" : "STATUS_CHANGED",
        metadata: { status: parsed.status },
      },
    });

    if (
      parsed.confidenceLevel !== undefined &&
      parsed.confidenceLevel !== null &&
      parsed.confidenceLevel !== existing?.confidenceLevel
    ) {
      await prisma.confidenceHistory.create({
        data: {
          userId: user.id,
          questionId: parsed.questionId,
          confidenceLevel: parsed.confidenceLevel,
          source: "MANUAL",
        },
      });
    }

    return ok({ progress: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
