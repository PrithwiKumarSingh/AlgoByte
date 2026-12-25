import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { SheetUpsertSchema } from "@/lib/validations/question";
import { recordAuditLog } from "@/server/services/audit-service";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const PatchSheetSchema = SheetUpsertSchema.partial().extend({
  isArchived: z.boolean().optional(),
  reorderQuestionIds: z.array(z.string()).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminApi();
    const { id } = await context.params;
    const body = PatchSheetSchema.parse(await req.json());

    const existing = await prisma.sheet.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Sheet not found", 404, "NOT_FOUND");
    }

    const sheet = await prisma.$transaction(async (tx) => {
      if (body.reorderQuestionIds) {
        for (let i = 0; i < body.reorderQuestionIds.length; i++) {
          const qId = body.reorderQuestionIds[i]!;
          await tx.questionSheet.updateMany({
            where: { sheetId: id, questionId: qId },
            data: { position: i + 1 },
          });
        }
      }

      return tx.sheet.update({
        where: { id },
        data: {
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.thumbnailUrl !== undefined
            ? { thumbnailUrl: body.thumbnailUrl || null }
            : {}),
          ...(body.visibility !== undefined ? { visibility: body.visibility } : {}),
          ...(body.isPublished !== undefined ? { isPublished: body.isPublished } : {}),
          ...(body.isArchived !== undefined ? { isArchived: body.isArchived } : {}),
          ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
        },
      });
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "SHEET_UPDATED",
      targetType: "Sheet",
      targetId: sheet.id,
      details: body,
    });

    return ok({ sheet });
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

    const existing = await prisma.sheet.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Sheet not found", 404, "NOT_FOUND");
    }

    await prisma.sheet.delete({ where: { id } });

    await recordAuditLog({
      actorId: admin.id,
      action: "SHEET_DELETED",
      targetType: "Sheet",
      targetId: id,
      details: { name: existing.name },
    });

    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
