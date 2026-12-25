import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await requireUserApi();
    const { slug } = await context.params;

    const sheet = await prisma.sheet.findUnique({
      where: { slug },
      select: { id: true, isPublished: true, isArchived: true },
    });

    if (!sheet || !sheet.isPublished || sheet.isArchived) {
      throw new AppError("Sheet not found", 404, "NOT_FOUND");
    }

    const existing = await prisma.userSheet.findUnique({
      where: { userId_sheetId: { userId: user.id, sheetId: sheet.id } },
    });

    if (existing) {
      await prisma.userSheet.delete({ where: { id: existing.id } });
      return ok({ followed: false });
    }

    await prisma.userSheet.create({
      data: { userId: user.id, sheetId: sheet.id },
    });

    await prisma.userActivity.create({
      data: {
        userId: user.id,
        activityType: "SHEET_STARTED",
        metadata: { sheetId: sheet.id },
      },
    });

    return ok({ followed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
