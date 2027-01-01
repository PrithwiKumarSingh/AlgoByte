import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { slugify } from "@/lib/utils/slug";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const CreateCustomSheetSchema = z.object({
  name: z.string().trim().min(2).max(140),
  description: z.string().trim().max(2000).nullable().optional(),
  questionIds: z.array(z.string().min(1)).default([]),
  duplicateFromSheetId: z.string().min(1).optional(),
});

export async function GET() {
  try {
    const user = await requireUserApi();
    const sheets = await prisma.sheet.findMany({
      where: { ownerId: user.id, isCustom: true, isArchived: false },
      orderBy: { updatedAt: "desc" },
      include: {
        _count: { select: { questions: true } },
      },
    });
    return ok({ sheets });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = CreateCustomSheetSchema.parse(await req.json());

    let questionIds = [...body.questionIds];
    let name = body.name;
    let description = body.description ?? null;

    if (body.duplicateFromSheetId) {
      const source = await prisma.sheet.findUnique({
        where: { id: body.duplicateFromSheetId },
        include: {
          questions: { orderBy: { position: "asc" }, select: { questionId: true } },
        },
      });
      if (!source || (!source.isPublished && source.ownerId !== user.id)) {
        throw new AppError("Source sheet not found", 404, "NOT_FOUND");
      }
      questionIds = source.questions.map((q) => q.questionId);
      if (!body.name) name = `${source.name} (Copy)`;
      if (description === null) description = source.description;
    }

    const baseSlug = slugify(name) || "custom-sheet";
    const slug = `${baseSlug}-${user.id.slice(0, 5)}-${Date.now().toString(36)}`;

    const sheet = await prisma.$transaction(async (tx) => {
      const created = await tx.sheet.create({
        data: {
          name,
          slug,
          description,
          ownerId: user.id,
          isCustom: true,
          visibility: "PRIVATE",
          isPublished: false,
        },
      });

      const uniqueIds = Array.from(new Set(questionIds));
      for (let i = 0; i < uniqueIds.length; i++) {
        await tx.questionSheet.create({
          data: {
            sheetId: created.id,
            questionId: uniqueIds[i]!,
            position: i + 1,
          },
        });
      }

      return created;
    });

    return ok({ sheet }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
