import { prisma } from "@/lib/prisma/client";
import type { Prisma } from "@prisma/client";

export async function recordAuditLog(params: {
  actorId: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  details?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId ?? null,
      details: params.details,
      ipAddress: params.ipAddress ?? null,
    },
  });
}
