import { NextRequest } from "next/server";
import { requireAdminApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { SheetUpsertSchema } from "@/lib/validations/question";
import { slugify } from "@/lib/utils/slug";
import { recordAuditLog } from "@/server/services/audit-service";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET() {
  try {
    await requireAdminApi();
    const sheets = await prisma.sheet.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      include: {
        _count: { select: { questions: true, userSheets: true } },
      },
    });
    return ok({ sheets });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const body = SheetUpsertSchema.parse(await req.json());
    const baseSlug = slugify(body.name) || "sheet";
    const existing = await prisma.sheet.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const sheet = await prisma.sheet.create({
      data: {
        name: body.name,
        slug,
        description: body.description ?? null,
        thumbnailUrl: body.thumbnailUrl || null,
        visibility: body.visibility,
        isPublished: body.isPublished,
        sortOrder: body.sortOrder,
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "SHEET_CREATED",
      targetType: "Sheet",
      targetId: sheet.id,
      details: { name: sheet.name, isPublished: sheet.isPublished },
    });

    return ok({ sheet }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
