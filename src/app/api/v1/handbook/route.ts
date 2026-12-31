import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { HandbookProgressSchema } from "@/lib/validations/knowledge";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const search = req.nextUrl.searchParams.get("search")?.trim();

    const entries = await prisma.patternHandbook.findMany({
      where: {
        isPublished: true,
        isArchived: false,
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: "insensitive" } },
                { introduction: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        progress: { where: { userId: user.id }, take: 1 },
      },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    });

    return ok({
      entries: entries.map((e) => ({
        ...e,
        userProgress: e.progress[0] ?? null,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = HandbookProgressSchema.parse(await req.json());

    const progress = await prisma.patternHandbookProgress.upsert({
      where: {
        userId_handbookId: { userId: user.id, handbookId: body.handbookId },
      },
      update: {
        ...(body.isStudied !== undefined
          ? {
              isStudied: body.isStudied,
              studiedAt: body.isStudied ? new Date() : null,
            }
          : {}),
        ...(body.isBookmarked !== undefined
          ? { isBookmarked: body.isBookmarked }
          : {}),
        ...(body.privateNotes !== undefined
          ? { privateNotes: body.privateNotes }
          : {}),
      },
      create: {
        userId: user.id,
        handbookId: body.handbookId,
        isStudied: body.isStudied ?? false,
        studiedAt: body.isStudied ? new Date() : null,
        isBookmarked: body.isBookmarked ?? false,
        privateNotes: body.privateNotes ?? null,
      },
    });

    return ok({ progress });
  } catch (error) {
    return handleApiError(error);
  }
}
