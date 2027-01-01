import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { slugify } from "@/lib/utils/slug";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const PublicProfileSchema = z.object({
  isPublicProfile: z.boolean(),
  publicHandle: z.string().trim().min(3).max(40).optional(),
  publicBio: z.string().trim().max(500).nullable().optional(),
});

export async function GET() {
  try {
    const user = await requireUserApi();
    const record = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        isPublicProfile: true,
        publicHandle: true,
        publicBio: true,
      },
    });
    return ok({ profile: record });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = PublicProfileSchema.parse(await req.json());

    const handle = body.publicHandle ? slugify(body.publicHandle) : undefined;
    if (handle) {
      const taken = await prisma.user.findUnique({
        where: { publicHandle: handle },
        select: { id: true },
      });
      if (taken && taken.id !== user.id) {
        throw new AppError("Handle is already taken", 409, "HANDLE_TAKEN");
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        isPublicProfile: body.isPublicProfile,
        ...(handle ? { publicHandle: handle } : {}),
        ...(body.publicBio !== undefined ? { publicBio: body.publicBio } : {}),
      },
      select: {
        isPublicProfile: true,
        publicHandle: true,
        publicBio: true,
      },
    });

    return ok({ profile: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
