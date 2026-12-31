import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import {
  PersonalTagCreateSchema,
  PersonalTagLinkSchema,
} from "@/lib/validations/knowledge";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

export async function GET() {
  try {
    const user = await requireUserApi();
    const tags = await prisma.personalTag.findMany({
      where: { userId: user.id },
      include: { _count: { select: { links: true } } },
      orderBy: { name: "asc" },
    });
    return ok({ tags });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = PersonalTagCreateSchema.parse(await req.json());
    const normalizedName = body.name.toLowerCase().trim();

    const existing = await prisma.personalTag.findUnique({
      where: { userId_normalizedName: { userId: user.id, normalizedName } },
    });
    if (existing) {
      throw new AppError("Tag already exists", 409, "DUPLICATE_TAG");
    }

    const tag = await prisma.personalTag.create({
      data: {
        userId: user.id,
        name: body.name.trim(),
        normalizedName,
        color: body.color ?? null,
      },
    });
    return ok({ tag }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = PersonalTagLinkSchema.parse(await req.json());

    const tag = await prisma.personalTag.findUnique({ where: { id: body.tagId } });
    if (!tag || tag.userId !== user.id) {
      throw new AppError("Tag not found", 404, "NOT_FOUND");
    }

    if (body.action === "ATTACH") {
      await prisma.personalTagLink.upsert({
        where: {
          tagId_entityType_entityId: {
            tagId: body.tagId,
            entityType: body.entityType,
            entityId: body.entityId,
          },
        },
        update: {},
        create: {
          tagId: body.tagId,
          entityType: body.entityType,
          entityId: body.entityId,
        },
      });
      return ok({ attached: true });
    }

    await prisma.personalTagLink.deleteMany({
      where: {
        tagId: body.tagId,
        entityType: body.entityType,
        entityId: body.entityId,
      },
    });
    return ok({ attached: false });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const id = req.nextUrl.searchParams.get("id");
    if (!id) throw new AppError("Missing tag id", 400, "BAD_REQUEST");

    const tag = await prisma.personalTag.findUnique({ where: { id } });
    if (!tag || tag.userId !== user.id) {
      throw new AppError("Tag not found", 404, "NOT_FOUND");
    }

    // Deleting tag removes PersonalTagLink rows via cascade without deleting associated entities
    await prisma.personalTag.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
