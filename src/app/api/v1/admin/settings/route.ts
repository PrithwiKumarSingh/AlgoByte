import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/server/services/audit-service";
import { handleApiError, ok } from "@/lib/utils/api-response";
import type { Prisma } from "@prisma/client";

const SettingSchema = z.object({
  key: z.string().min(1).max(80),
  value: z.unknown(),
});

export async function GET() {
  try {
    await requireAdminApi();
    const settings = await prisma.platformSetting.findMany({
      orderBy: { key: "asc" },
    });
    return ok({ settings });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const body = SettingSchema.parse(await req.json());

    const setting = await prisma.platformSetting.upsert({
      where: { key: body.key },
      update: { value: body.value as Prisma.InputJsonValue },
      create: {
        key: body.key,
        value: body.value as Prisma.InputJsonValue,
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "PLATFORM_SETTING_UPDATED",
      targetType: "PlatformSetting",
      targetId: body.key,
    });

    return ok({ setting });
  } catch (error) {
    return handleApiError(error);
  }
}
