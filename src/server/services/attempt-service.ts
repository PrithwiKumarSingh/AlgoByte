import { prisma } from "@/lib/prisma/client";
import { AppError } from "@/lib/utils/api-response";
import type { AttemptOutcome, QuestionStatus } from "@prisma/client";

export async function recordQuestionAttempt(
  userId: string,
  input: {
    questionId: string;
    startedAt: string;
    endedAt?: string;
    durationSeconds: number;
    outcome: AttemptOutcome;
    confidenceLevel?: number | null;
    approachUsed?: string | null;
    hintsUsed: boolean;
    viewedSolution: boolean;
    solutionId?: string | null;
    notes?: string | null;
  }
) {
  const question = await prisma.question.findUnique({
    where: { id: input.questionId },
    select: { id: true },
  });
  if (!question) {
    throw new AppError("Question not found", 404, "NOT_FOUND");
  }

  const startedAt = new Date(input.startedAt);
  const endedAt = input.endedAt ? new Date(input.endedAt) : new Date();
  const isSolvedOutcome =
    input.outcome === "SOLVED_INDEPENDENTLY" ||
    input.outcome === "SOLVED_WITH_HINTS" ||
    input.outcome === "SOLVED_AFTER_SOLUTION";

  return prisma.$transaction(async (tx) => {
    const attempt = await tx.questionAttempt.create({
      data: {
        userId,
        questionId: input.questionId,
        startedAt,
        endedAt,
        durationSeconds: input.durationSeconds,
        outcome: input.outcome,
        confidenceLevel: input.confidenceLevel ?? null,
        approachUsed: input.approachUsed ?? null,
        hintsUsed: input.hintsUsed,
        viewedSolution: input.viewedSolution,
        solutionId: input.solutionId ?? null,
        notes: input.notes ?? null,
      },
    });

    const existingProgress = await tx.userProgress.findUnique({
      where: { userId_questionId: { userId, questionId: input.questionId } },
    });

    const nextStatus: QuestionStatus = existingProgress?.status
      ? existingProgress.status === "NOT_STARTED"
        ? isSolvedOutcome
          ? "SOLVED"
          : "ATTEMPTED"
        : existingProgress.status
      : isSolvedOutcome
        ? "SOLVED"
        : "ATTEMPTED";

    await tx.userProgress.upsert({
      where: { userId_questionId: { userId, questionId: input.questionId } },
      update: {
        status: nextStatus,
        firstAttemptedAt: existingProgress?.firstAttemptedAt ?? startedAt,
        solvedAt: existingProgress?.solvedAt ?? (isSolvedOutcome ? endedAt : null),
        ...(input.confidenceLevel !== undefined && input.confidenceLevel !== null
          ? { confidenceLevel: input.confidenceLevel }
          : {}),
      },
      create: {
        userId,
        questionId: input.questionId,
        status: nextStatus,
        firstAttemptedAt: startedAt,
        solvedAt: isSolvedOutcome ? endedAt : null,
        confidenceLevel: input.confidenceLevel ?? null,
      },
    });

    if (input.confidenceLevel !== undefined && input.confidenceLevel !== null) {
      await tx.confidenceHistory.create({
        data: {
          userId,
          questionId: input.questionId,
          confidenceLevel: input.confidenceLevel,
          source: "ATTEMPT",
        },
      });
    }

    await tx.userActivity.create({
      data: {
        userId,
        questionId: input.questionId,
        activityType: "ATTEMPT_RECORDED",
        metadata: {
          outcome: input.outcome,
          durationSeconds: input.durationSeconds,
        },
      },
    });

    return attempt;
  });
}

export async function listQuestionAttempts(userId: string, questionId?: string) {
  return prisma.questionAttempt.findMany({
    where: {
      userId,
      ...(questionId ? { questionId } : {}),
    },
    include: {
      question: {
        select: { id: true, title: true, slug: true, difficulty: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}
