import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { HandbookUpsertSchema } from "@/lib/validations/knowledge";
import { slugify } from "@/lib/utils/slug";
import { recordAuditLog } from "@/server/services/audit-service";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

export async function GET() {
  try {
    await requireAdminApi();
    const entries = await prisma.patternHandbook.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return ok({ entries });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const body = HandbookUpsertSchema.parse(await req.json());
    const baseSlug = slugify(body.title) || "pattern-guide";

    let entry;
    if (body.id) {
      entry = await prisma.patternHandbook.update({
        where: { id: body.id },
        data: {
          patternId: body.patternId ?? null,
          title: body.title,
          introduction: body.introduction,
          whatItSolves: body.whatItSolves,
          whenToUse: body.whenToUse,
          whenNotToUse: body.whenNotToUse,
          recognitionSignals: body.recognitionSignals,
          commonProblemTypes: body.commonProblemTypes,
          stepByStep: body.stepByStep,
          pseudocode: body.pseudocode,
          codeTemplates: body.codeTemplates,
          complexityNotes: body.complexityNotes,
          commonMistakes: body.commonMistakes,
          edgeCases: body.edgeCases,
          prerequisites: body.prerequisites,
          relatedPatterns: body.relatedPatterns,
          relatedQuestionIds: body.relatedQuestionIds,
          sortOrder: body.sortOrder,
          isPublished: body.isPublished,
        },
      });
    } else {
      const taken = await prisma.patternHandbook.findUnique({
        where: { slug: baseSlug },
        select: { id: true },
      });
      const slug = taken ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

      entry = await prisma.patternHandbook.create({
        data: {
          patternId: body.patternId ?? null,
          title: body.title,
          slug,
          introduction: body.introduction,
          whatItSolves: body.whatItSolves,
          whenToUse: body.whenToUse,
          whenNotToUse: body.whenNotToUse,
          recognitionSignals: body.recognitionSignals,
          commonProblemTypes: body.commonProblemTypes,
          stepByStep: body.stepByStep,
          pseudocode: body.pseudocode,
          codeTemplates: body.codeTemplates,
          complexityNotes: body.complexityNotes,
          commonMistakes: body.commonMistakes,
          edgeCases: body.edgeCases,
          prerequisites: body.prerequisites,
          relatedPatterns: body.relatedPatterns,
          relatedQuestionIds: body.relatedQuestionIds,
          sortOrder: body.sortOrder,
          isPublished: body.isPublished,
        },
      });
    }

    await recordAuditLog({
      actorId: admin.id,
      action: body.id ? "HANDBOOK_UPDATED" : "HANDBOOK_CREATED",
      targetType: "PatternHandbook",
      targetId: entry.id,
      details: { title: entry.title, isPublished: entry.isPublished },
    });

    return ok({ entry }, body.id ? 200 : 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const body = z
      .object({
        id: z.string().min(1),
        isPublished: z.boolean().optional(),
        isArchived: z.boolean().optional(),
      })
      .parse(await req.json());

    const existing = await prisma.patternHandbook.findUnique({
      where: { id: body.id },
    });
    if (!existing) throw new AppError("Handbook entry not found", 404, "NOT_FOUND");

    const entry = await prisma.patternHandbook.update({
      where: { id: body.id },
      data: {
        ...(body.isPublished !== undefined ? { isPublished: body.isPublished } : {}),
        ...(body.isArchived !== undefined ? { isArchived: body.isArchived } : {}),
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "HANDBOOK_STATUS_CHANGED",
      targetType: "PatternHandbook",
      targetId: entry.id,
      details: body,
    });

    return ok({ entry });
  } catch (error) {
    return handleApiError(error);
  }
}
