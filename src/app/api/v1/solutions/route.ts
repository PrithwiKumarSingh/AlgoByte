import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { SolutionSaveSchema } from "@/lib/validations/question";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import { checkRateLimit } from "@/lib/utils/rate-limit";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const questionId = req.nextUrl.searchParams.get("questionId");

    const solutions = await prisma.solution.findMany({
      where: {
        userId: user.id,
        ...(questionId ? { questionId } : {}),
      },
      include: {
        question: {
          select: { id: true, title: true, slug: true, difficulty: true },
        },
      },
      orderBy: [{ updatedAt: "desc" }],
    });

    return ok({ solutions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const rl = checkRateLimit(`solutions:${user.id}`, 60, 60_000);
    if (!rl.allowed) {
      throw new AppError("Too many save requests", 429, "RATE_LIMITED");
    }

    const body = await req.json();
    const parsed = SolutionSaveSchema.parse(body);

    const question = await prisma.question.findUnique({
      where: { id: parsed.questionId },
      select: { id: true },
    });
    if (!question) {
      throw new AppError("Question not found", 404, "NOT_FOUND");
    }

    let solution;
    if (parsed.id) {
      const existing = await prisma.solution.findUnique({
        where: { id: parsed.id },
      });
      if (!existing || existing.userId !== user.id) {
        throw new AppError("Solution not found", 404, "NOT_FOUND");
      }

      if (
        parsed.expectedVersion !== undefined &&
        parsed.expectedVersion !== existing.version
      ) {
        throw new AppError(
          "Version conflict: solution was modified in another session",
          409,
          "CONFLICT",
          { serverVersion: existing.version, serverUpdatedAt: existing.updatedAt }
        );
      }

      solution = await prisma.$transaction(async (tx) => {
        if (parsed.isPrimary) {
          await tx.solution.updateMany({
            where: { userId: user.id, questionId: parsed.questionId },
            data: { isPrimary: false },
          });
        }

        const updated = await tx.solution.update({
          where: { id: existing.id },
          data: {
            title: parsed.title,
            language: parsed.language,
            code: parsed.code,
            timeComplexity: parsed.timeComplexity ?? null,
            spaceComplexity: parsed.spaceComplexity ?? null,
            explanation: parsed.explanation ?? null,
            isPrimary: parsed.isPrimary ?? existing.isPrimary,
            version: { increment: 1 },
          },
        });

        // Avoid creating a permanent revision for every auto-save keystroke:
        // create revision on explicit save/checkpoint or when >= 5 minutes since last revision
        const latestRev = await tx.solutionRevision.findFirst({
          where: { solutionId: updated.id },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        });
        const elapsedMs = latestRev
          ? Date.now() - latestRev.createdAt.getTime()
          : Infinity;

        if (parsed.createRevision || parsed.checkpointName || elapsedMs >= 300_000) {
          await tx.solutionRevision.create({
            data: {
              solutionId: updated.id,
              title: updated.title,
              language: updated.language,
              code: updated.code,
              timeComplexity: updated.timeComplexity,
              spaceComplexity: updated.spaceComplexity,
              explanation: updated.explanation,
              checkpointName: parsed.checkpointName ?? null,
              isCheckpoint: Boolean(parsed.checkpointName),
            },
          });
        }

        return updated;
      });
    } else {
      solution = await prisma.$transaction(async (tx) => {
        if (parsed.isPrimary) {
          await tx.solution.updateMany({
            where: { userId: user.id, questionId: parsed.questionId },
            data: { isPrimary: false },
          });
        }

        const created = await tx.solution.create({
          data: {
            userId: user.id,
            questionId: parsed.questionId,
            title: parsed.title,
            language: parsed.language,
            code: parsed.code,
            timeComplexity: parsed.timeComplexity ?? null,
            spaceComplexity: parsed.spaceComplexity ?? null,
            explanation: parsed.explanation ?? null,
            isPrimary: parsed.isPrimary ?? false,
          },
        });

        await tx.solutionRevision.create({
          data: {
            solutionId: created.id,
            title: created.title,
            language: created.language,
            code: created.code,
            timeComplexity: created.timeComplexity,
            spaceComplexity: created.spaceComplexity,
            explanation: created.explanation,
          },
        });

        return created;
      });
    }

    await prisma.userActivity.create({
      data: {
        userId: user.id,
        questionId: parsed.questionId,
        activityType: "SOLUTION_SAVED",
        metadata: { language: parsed.language, solutionId: solution.id },
      },
    });

    return ok({ solution });
  } catch (error) {
    return handleApiError(error);
  }
}
