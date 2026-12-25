import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/server/services/audit-service";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const UpdateRoleSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["USER", "ADMIN"]),
});

export async function GET() {
  try {
    await requireAdminApi();
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            progress: true,
            solutions: true,
          },
        },
      },
    });
    return ok({ users });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const body = UpdateRoleSchema.parse(await req.json());

    if (body.userId === admin.id && body.role !== "ADMIN") {
      throw new AppError(
        "Administrators cannot demote their own account",
        400,
        "SELF_DEMOTE_FORBIDDEN"
      );
    }

    const updated = await prisma.user.update({
      where: { id: body.userId },
      data: { role: body.role },
      select: { id: true, email: true, role: true },
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "USER_ROLE_UPDATED",
      targetType: "User",
      targetId: updated.id,
      details: { role: updated.role },
    });

    return ok({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
