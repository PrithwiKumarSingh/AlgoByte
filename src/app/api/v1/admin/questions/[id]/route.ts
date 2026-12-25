import { NextRequest } from "next/server";
import { requireAdminApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { QuestionUpsertSchema } from "@/lib/validations/question";
import { extractExternalProblemIdentity } from "@/lib/utils/slug";
import { recordAuditLog } from "@/server/services/audit-service";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminApi();
    const { id } = await context.params;
    const body = QuestionUpsertSchema.partial().parse(await req.json());

    const existing = await prisma.question.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Question not found", 404, "NOT_FOUND");
    }

    const identity =
      body.problemUrl !== undefined
        ? extractExternalProblemIdentity(body.problemUrl || null)
        : null;

    const updated = await prisma.$transaction(async (tx) => {
      if (body.topicIds) {
        await tx.questionTopic.deleteMany({ where: { questionId: id } });
        if (body.topicIds.length > 0) {
          await tx.questionTopic.createMany({
            data: body.topicIds.map((topicId) => ({ questionId: id, topicId })),
          });
        }
      }
      if (body.patternIds) {
        await tx.questionPattern.deleteMany({ where: { questionId: id } });
        if (body.patternIds.length > 0) {
          await tx.questionPattern.createMany({
            data: body.patternIds.map((patternId) => ({ questionId: id, patternId })),
          });
        }
      }
      if (body.companyIds) {
        await tx.questionCompany.deleteMany({ where: { questionId: id } });
        if (body.companyIds.length > 0) {
          await tx.questionCompany.createMany({
            data: body.companyIds.map((companyId) => ({ questionId: id, companyId })),
          });
        }
      }

      return tx.question.update({
        where: { id },
        data: {
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.difficulty !== undefined ? { difficulty: body.difficulty } : {}),
          ...(body.problemUrl !== undefined
            ? {
                problemUrl: body.problemUrl || null,
                canonicalUrl: identity?.canonicalUrl ?? null,
                externalId: identity?.externalId ?? null,
                externalPlatform: identity?.externalPlatform ?? null,
              }
            : {}),
        },
      });
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "QUESTION_UPDATED",
      targetType: "Question",
      targetId: id,
    });

    return ok({ question: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminApi();
    const { id } = await context.params;

    const existing = await prisma.question.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Question not found", 404, "NOT_FOUND");
    }

    await prisma.question.delete({ where: { id } });

    await recordAuditLog({
      actorId: admin.id,
      action: "QUESTION_DELETED",
      targetType: "Question",
      targetId: id,
      details: { title: existing.title },
    });

    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
