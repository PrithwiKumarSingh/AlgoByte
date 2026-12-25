import { NextRequest } from "next/server";
import { requireAdminApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { QuestionUpsertSchema } from "@/lib/validations/question";
import { extractExternalProblemIdentity, slugify } from "@/lib/utils/slug";
import { recordAuditLog } from "@/server/services/audit-service";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    await requireAdminApi();
    const search = req.nextUrl.searchParams.get("search")?.trim();

    const questions = await prisma.question.findMany({
      where: search
        ? { title: { contains: search, mode: "insensitive" } }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        topics: { include: { topic: true } },
        patterns: { include: { pattern: true } },
        companies: { include: { company: true } },
        sheets: { include: { sheet: { select: { id: true, name: true } } } },
      },
    });

    return ok({ questions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const body = QuestionUpsertSchema.parse(await req.json());
    const identity = extractExternalProblemIdentity(body.problemUrl || null);
    const baseSlug = slugify(body.title) || "question";
    const existingSlug = await prisma.question.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const question = await prisma.question.create({
      data: {
        title: body.title,
        slug,
        description: body.description ?? null,
        difficulty: body.difficulty,
        problemUrl: body.problemUrl || null,
        canonicalUrl: identity.canonicalUrl,
        externalId: identity.externalId,
        externalPlatform: identity.externalPlatform,
        topics: {
          create: body.topicIds.map((topicId) => ({ topicId })),
        },
        patterns: {
          create: body.patternIds.map((patternId) => ({ patternId })),
        },
        companies: {
          create: body.companyIds.map((companyId) => ({ companyId })),
        },
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "QUESTION_CREATED",
      targetType: "Question",
      targetId: question.id,
      details: { title: question.title },
    });

    return ok({ question }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
