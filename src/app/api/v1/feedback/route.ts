import { NextRequest } from "next/server";
import { z } from "zod";
import {
  requireAdminApi,
  requireUserApi,
} from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const FeedbackCreateSchema = z.object({
  category: z.enum([
    "BUG_REPORT",
    "FEATURE_REQUEST",
    "BROKEN_LINK",
    "INCORRECT_INFO",
    "GENERAL",
  ]),
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().min(5).max(5000),
  relatedQuestionId: z.string().min(1).nullable().optional(),
  reproductionSteps: z.string().trim().max(3000).nullable().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const scope = req.nextUrl.searchParams.get("scope");
    if (scope === "admin") {
      await requireAdminApi();
      const items = await prisma.feedback.findMany({
        include: { user: { select: { email: true, name: true } } },
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      return ok({ feedback: items });
    }

    const user = await requireUserApi();
    const items = await prisma.feedback.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return ok({ feedback: items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const rl = checkRateLimit(`feedback:${user.id}`, 10, 60_000);
    if (!rl.allowed) {
      throw new AppError("Too many feedback submissions", 429, "RATE_LIMITED");
    }

    const body = FeedbackCreateSchema.parse(await req.json());
    const item = await prisma.feedback.create({
      data: {
        userId: user.id,
        category: body.category,
        title: body.title,
        description: body.description,
        relatedQuestionId: body.relatedQuestionId ?? null,
        reproductionSteps: body.reproductionSteps ?? null,
      },
    });
    return ok({ feedback: item }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdminApi();
    const body = z
      .object({
        id: z.string().min(1),
        status: z.enum(["OPEN", "IN_REVIEW", "RESOLVED", "ARCHIVED"]),
        adminNotes: z.string().trim().max(2000).nullable().optional(),
      })
      .parse(await req.json());

    const item = await prisma.feedback.update({
      where: { id: body.id },
      data: {
        status: body.status,
        ...(body.adminNotes !== undefined ? { adminNotes: body.adminNotes } : {}),
      },
    });
    return ok({ feedback: item });
  } catch (error) {
    return handleApiError(error);
  }
}
