import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { CodeTemplateUpsertSchema } from "@/lib/validations/knowledge";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const search = req.nextUrl.searchParams.get("search")?.trim();
    const favoritesOnly = req.nextUrl.searchParams.get("favorite") === "true";

    const templates = await prisma.codeTemplate.findMany({
      where: {
        userId: user.id,
        ...(favoritesOnly ? { isFavorite: true } : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        revisions: { orderBy: { createdAt: "desc" }, take: 10 },
      },
      orderBy: [{ isFavorite: "desc" }, { updatedAt: "desc" }],
    });

    return ok({ templates });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = CodeTemplateUpsertSchema.parse(await req.json());

    if (body.id) {
      const existing = await prisma.codeTemplate.findUnique({
        where: { id: body.id },
      });
      if (!existing || existing.userId !== user.id) {
        throw new AppError("Template not found", 404, "NOT_FOUND");
      }

      const template = await prisma.$transaction(async (tx) => {
        const updated = await tx.codeTemplate.update({
          where: { id: existing.id },
          data: {
            title: body.title,
            description: body.description ?? null,
            language: body.language,
            code: body.code,
            timeComplexity: body.timeComplexity ?? null,
            spaceComplexity: body.spaceComplexity ?? null,
            usageExplanation: body.usageExplanation ?? null,
            patternNames: body.patternNames,
            topicNames: body.topicNames,
            tags: body.tags,
            ...(body.isFavorite !== undefined
              ? { isFavorite: body.isFavorite }
              : {}),
          },
        });
        await tx.codeTemplateRevision.create({
          data: {
            templateId: updated.id,
            title: updated.title,
            language: updated.language,
            code: updated.code,
          },
        });
        return updated;
      });
      return ok({ template });
    }

    const template = await prisma.$transaction(async (tx) => {
      const created = await tx.codeTemplate.create({
        data: {
          userId: user.id,
          title: body.title,
          description: body.description ?? null,
          language: body.language,
          code: body.code,
          timeComplexity: body.timeComplexity ?? null,
          spaceComplexity: body.spaceComplexity ?? null,
          usageExplanation: body.usageExplanation ?? null,
          patternNames: body.patternNames,
          topicNames: body.topicNames,
          tags: body.tags,
          isFavorite: body.isFavorite ?? false,
        },
      });
      await tx.codeTemplateRevision.create({
        data: {
          templateId: created.id,
          title: created.title,
          language: created.language,
          code: created.code,
        },
      });
      return created;
    });

    return ok({ template }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
