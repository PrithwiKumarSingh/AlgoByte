import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const existing = await prisma.personalTestCase.findUnique({
      where: { id },
    });
    if (!existing || existing.userId !== user.id) {
      throw new AppError("Test case not found", 404, "NOT_FOUND");
    }
    await prisma.personalTestCase.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
