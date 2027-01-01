import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const PatchCustomSheetSchema = z.object({
  name: z.string().trim().min(2).max(140).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  addQuestionId: z.string().min(1).optional(),
  removeQuestionId: z.string().min(1).optional(),
  reorderQuestionIds: z.array(z.string().min(1)).optional(),
  isArchived: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const body = PatchCustomSheetSchema.parse(await req.json());

    const existing = await prisma.sheet.findUnique({ where: { id } });
    if (!existing || existing.ownerId !== user.id || !existing.isCustom) {
      throw new AppError("Custom sheet not found", 404, "NOT_FOUND");
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (body.addQuestionId) {
        const count = await tx.questionSheet.count({ where: { sheetId: id } });
        await tx.questionSheet.upsert({
          where: {
            questionId_sheetId: { questionId: body.addQuestionId, sheetId: id },
          },
          update: {},
          create: {
            sheetId: id,
            questionId: body.addQuestionId,
            position: count + 1,
          },
        });
      }

      if (body.removeQuestionId) {
        await tx.questionSheet.deleteMany({
          where: { sheetId: id, questionId: body.removeQuestionId },
        });
      }

      if (body.reorderQuestionIds) {
        for (let i = 0; i < body.reorderQuestionIds.length; i++) {
          await tx.questionSheet.updateMany({
            where: { sheetId: id, questionId: body.reorderQuestionIds[i]! },
            data: { position: i + 1 },
          });
        }
      }

      return tx.sheet.update({
        where: { id },
        data: {
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.description !== undefined
            ? { description: body.description }
            : {}),
          ...(body.isArchived !== undefined
            ? { isArchived: body.isArchived }
            : {}),
        },
      });
    });

    return ok({ sheet: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const existing = await prisma.sheet.findUnique({ where: { id } });
    if (!existing || existing.ownerId !== user.id || !existing.isCustom) {
      throw new AppError("Custom sheet not found", 404, "NOT_FOUND");
    }

    await prisma.sheet.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
