import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET() {
  try {
    const user = await requireUserApi();
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);

    // On-demand check for due/overdue revisions (idempotent via dedupeKey)
    const dueCount = await prisma.revisionSchedule.count({
      where: {
        userId: user.id,
        status: { in: ["SCHEDULED", "POSTPONED"] },
        nextReviewAt: { lte: now },
      },
    });

    if (dueCount > 0) {
      const dedupeKey = `rev_due_${user.id}_${todayKey}`;
      await prisma.notification.upsert({
        where: { dedupeKey },
        update: {},
        create: {
          userId: user.id,
          type: "REVISION_DUE",
          title: "Revisions Due Today",
          message: `You have ${dueCount} question(s) scheduled for spaced repetition review.`,
          linkUrl: "/revision",
          dedupeKey,
        },
      });
    }

    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return ok({ notifications, unreadCount });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = z
      .object({
        id: z.string().min(1).optional(),
        markAllRead: z.boolean().optional(),
      })
      .parse(await req.json());

    if (body.markAllRead) {
      await prisma.notification.updateMany({
        where: { userId: user.id, isRead: false },
        data: { isRead: true },
      });
    } else if (body.id) {
      await prisma.notification.updateMany({
        where: { id: body.id, userId: user.id },
        data: { isRead: true },
      });
    }

    return ok({ updated: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const id = req.nextUrl.searchParams.get("id");
    if (id) {
      await prisma.notification.deleteMany({
        where: { id, userId: user.id },
      });
    }
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
