import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const body = z
      .object({
        isFavorite: z.boolean().optional(),
        duplicate: z.boolean().optional(),
      })
      .parse(await req.json());

    const existing = await prisma.codeTemplate.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      throw new AppError("Template not found", 404, "NOT_FOUND");
    }

    if (body.duplicate) {
      const copy = await prisma.codeTemplate.create({
        data: {
          userId: user.id,
          title: `${existing.title} (Copy)`,
          description: existing.description,
          language: existing.language,
          code: existing.code,
          timeComplexity: existing.timeComplexity,
          spaceComplexity: existing.spaceComplexity,
          usageExplanation: existing.usageExplanation,
          patternNames: existing.patternNames,
          topicNames: existing.topicNames,
          tags: existing.tags,
        },
      });
      return ok({ template: copy }, 201);
    }

    const template = await prisma.codeTemplate.update({
      where: { id },
      data: {
        ...(body.isFavorite !== undefined ? { isFavorite: body.isFavorite } : {}),
      },
    });
    return ok({ template });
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
    const existing = await prisma.codeTemplate.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      throw new AppError("Template not found", 404, "NOT_FOUND");
    }
    await prisma.codeTemplate.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
