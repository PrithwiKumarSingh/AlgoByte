import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { TaxonomyUpsertSchema } from "@/lib/validations/question";
import { slugify } from "@/lib/utils/slug";
import { recordAuditLog } from "@/server/services/audit-service";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const KindSchema = z.enum(["pattern", "topic", "company"]);

export async function GET(req: NextRequest) {
  try {
    await requireAdminApi();
    const kind = KindSchema.parse(req.nextUrl.searchParams.get("kind"));

    if (kind === "pattern") {
      const items = await prisma.pattern.findMany({
        orderBy: { name: "asc" },
        include: { _count: { select: { questions: true } } },
      });
      return ok({ items });
    }
    if (kind === "topic") {
      const items = await prisma.topic.findMany({
        orderBy: { name: "asc" },
        include: { _count: { select: { questions: true } } },
      });
      return ok({ items });
    }
    const items = await prisma.company.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { questions: true } } },
    });
    return ok({ items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const raw = await req.json();
    const kind = KindSchema.parse(raw.kind);
    const body = TaxonomyUpsertSchema.parse(raw);
    const slug = slugify(body.name);
    if (!slug) {
      throw new AppError("Invalid name", 400, "INVALID_NAME");
    }

    let created;
    if (kind === "pattern") {
      created = await prisma.pattern.upsert({
        where: { slug },
        update: { name: body.name, description: body.description ?? null },
        create: { name: body.name, slug, description: body.description ?? null },
      });
    } else if (kind === "topic") {
      created = await prisma.topic.upsert({
        where: { slug },
        update: { name: body.name, description: body.description ?? null },
        create: { name: body.name, slug, description: body.description ?? null },
      });
    } else {
      created = await prisma.company.upsert({
        where: { slug },
        update: { name: body.name, logoUrl: body.logoUrl || null },
        create: { name: body.name, slug, logoUrl: body.logoUrl || null },
      });
    }

    await recordAuditLog({
      actorId: admin.id,
      action: `TAXONOMY_UPSERT_${kind.toUpperCase()}`,
      targetType: kind,
      targetId: created.id,
      details: { name: body.name },
    });

    return ok({ item: created }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const kind = KindSchema.parse(req.nextUrl.searchParams.get("kind"));
    const id = req.nextUrl.searchParams.get("id");
    if (!id) throw new AppError("Missing id", 400, "BAD_REQUEST");

    if (kind === "pattern") {
      await prisma.pattern.delete({ where: { id } });
    } else if (kind === "topic") {
      await prisma.topic.delete({ where: { id } });
    } else {
      await prisma.company.delete({ where: { id } });
    }

    await recordAuditLog({
      actorId: admin.id,
      action: `TAXONOMY_DELETE_${kind.toUpperCase()}`,
      targetType: kind,
      targetId: id,
    });

    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
