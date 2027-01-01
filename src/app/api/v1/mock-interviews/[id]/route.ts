import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { ProgrammingLanguageEnum } from "@/lib/validations/question";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const PatchMockInterviewSchema = z.object({
  action: z.enum(["SAVE_DRAFT", "PAUSE", "RESUME", "COMPLETE"]),
  elapsedSeconds: z.number().int().min(0).max(86400).optional(),
  overallNotes: z.string().trim().max(5000).nullable().optional(),
  questionUpdate: z
    .object({
      id: z.string().min(1),
      draftCode: z.string().max(65536).optional(),
      draftLanguage: ProgrammingLanguageEnum.optional(),
      timeSpentSeconds: z.number().int().min(0).optional(),
    })
    .optional(),
  assessments: z
    .array(
      z.object({
        id: z.string().min(1),
        selfSolved: z.boolean(),
        solvedIndependently: z.boolean(),
        hintsUsed: z.boolean(),
        viewedSolution: z.boolean(),
        timeComplexity: z.string().trim().max(60).nullable().optional(),
        spaceComplexity: z.string().trim().max(60).nullable().optional(),
        confidenceLevel: z.number().int().min(1).max(5).nullable().optional(),
        notes: z.string().trim().max(2000).nullable().optional(),
      })
    )
    .optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;

    const interview = await prisma.mockInterview.findUnique({
      where: { id },
      include: { questions: { orderBy: { position: "asc" } } },
    });
    if (!interview || interview.userId !== user.id) {
      throw new AppError("Mock interview not found", 404, "NOT_FOUND");
    }

    const questionIds = interview.questions.map((q) => q.questionId);
    const questionRecords = await prisma.question.findMany({
      where: { id: { in: questionIds } },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        difficulty: true,
        problemUrl: true,
      },
    });
    const qMap = new Map(questionRecords.map((q) => [q.id, q]));

    return ok({
      interview: {
        ...interview,
        questions: interview.questions.map((mq) => ({
          ...mq,
          question: qMap.get(mq.questionId) ?? null,
        })),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const body = PatchMockInterviewSchema.parse(await req.json());

    const existing = await prisma.mockInterview.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      throw new AppError("Mock interview not found", 404, "NOT_FOUND");
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (body.questionUpdate) {
        await tx.mockInterviewQuestion.updateMany({
          where: { id: body.questionUpdate.id, interviewId: id },
          data: {
            ...(body.questionUpdate.draftCode !== undefined
              ? { draftCode: body.questionUpdate.draftCode }
              : {}),
            ...(body.questionUpdate.draftLanguage !== undefined
              ? { draftLanguage: body.questionUpdate.draftLanguage }
              : {}),
            ...(body.questionUpdate.timeSpentSeconds !== undefined
              ? { timeSpentSeconds: body.questionUpdate.timeSpentSeconds }
              : {}),
          },
        });
      }

      if (body.assessments) {
        for (const a of body.assessments) {
          const mq = await tx.mockInterviewQuestion.update({
            where: { id: a.id },
            data: {
              selfSolved: a.selfSolved,
              solvedIndependently: a.solvedIndependently,
              hintsUsed: a.hintsUsed,
              viewedSolution: a.viewedSolution,
              timeComplexity: a.timeComplexity ?? null,
              spaceComplexity: a.spaceComplexity ?? null,
              confidenceLevel: a.confidenceLevel ?? null,
              notes: a.notes ?? null,
            },
          });

          if (a.confidenceLevel) {
            await tx.confidenceHistory.create({
              data: {
                userId: user.id,
                questionId: mq.questionId,
                confidenceLevel: a.confidenceLevel,
                source: "MOCK_INTERVIEW",
              },
            });
          }
        }
      }

      const nextStatus =
        body.action === "PAUSE"
          ? "PAUSED"
          : body.action === "RESUME"
            ? "IN_PROGRESS"
            : body.action === "COMPLETE"
              ? "COMPLETED"
              : existing.status;

      return tx.mockInterview.update({
        where: { id },
        data: {
          status: nextStatus,
          ...(body.elapsedSeconds !== undefined
            ? { elapsedSeconds: body.elapsedSeconds }
            : {}),
          ...(body.overallNotes !== undefined
            ? { overallNotes: body.overallNotes }
            : {}),
          ...(body.action === "COMPLETE" ? { endedAt: new Date() } : {}),
        },
        include: { questions: { orderBy: { position: "asc" } } },
      });
    });

    return ok({ interview: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
