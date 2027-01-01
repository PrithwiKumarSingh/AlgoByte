import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const TimerActionSchema = z.object({
  questionId: z.string().min(1),
  action: z.enum(["START", "PAUSE", "RESUME", "STOP", "RESET", "CORRECT"]),
  correctedSeconds: z.number().int().min(0).max(86400).optional(),
});

function computeTotalSeconds(timer: {
  accumulatedSeconds: number;
  isRunning: boolean;
  lastResumedAt: Date | null;
}) {
  if (!timer.isRunning || !timer.lastResumedAt) {
    return timer.accumulatedSeconds;
  }
  const delta = Math.max(
    0,
    Math.floor((Date.now() - timer.lastResumedAt.getTime()) / 1000)
  );
  return timer.accumulatedSeconds + delta;
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const questionId = req.nextUrl.searchParams.get("questionId");
    if (!questionId) throw new AppError("questionId is required", 400, "BAD_REQUEST");

    const timer = await prisma.questionTimer.findUnique({
      where: { userId_questionId: { userId: user.id, questionId } },
    });

    return ok({
      timer: timer
        ? {
            ...timer,
            totalSeconds: computeTotalSeconds(timer),
          }
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = TimerActionSchema.parse(await req.json());
    const now = new Date();

    const existing = await prisma.questionTimer.findUnique({
      where: {
        userId_questionId: { userId: user.id, questionId: body.questionId },
      },
    });

    if (body.action === "START" || body.action === "RESUME") {
      if (existing?.isRunning) {
        return ok({
          timer: { ...existing, totalSeconds: computeTotalSeconds(existing) },
        });
      }

      // Prevent duplicate active timer sessions across questions by pausing any other running timer
      await prisma.questionTimer.updateMany({
        where: { userId: user.id, isRunning: true },
        data: { isRunning: false, lastResumedAt: null },
      });

      const timer = await prisma.questionTimer.upsert({
        where: {
          userId_questionId: { userId: user.id, questionId: body.questionId },
        },
        update: {
          isRunning: true,
          isCompleted: false,
          lastResumedAt: now,
        },
        create: {
          userId: user.id,
          questionId: body.questionId,
          startedAt: now,
          lastResumedAt: now,
          accumulatedSeconds: 0,
          isRunning: true,
        },
      });

      return ok({ timer: { ...timer, totalSeconds: computeTotalSeconds(timer) } });
    }

    if (!existing) {
      return ok({ timer: null });
    }

    if (body.action === "PAUSE" || body.action === "STOP") {
      const total = computeTotalSeconds(existing);
      const timer = await prisma.questionTimer.update({
        where: { id: existing.id },
        data: {
          accumulatedSeconds: total,
          isRunning: false,
          lastResumedAt: null,
          isCompleted: body.action === "STOP",
        },
      });
      return ok({ timer: { ...timer, totalSeconds: total } });
    }

    if (body.action === "RESET") {
      const timer = await prisma.questionTimer.update({
        where: { id: existing.id },
        data: {
          startedAt: now,
          lastResumedAt: null,
          accumulatedSeconds: 0,
          isRunning: false,
          isCompleted: false,
        },
      });
      return ok({ timer: { ...timer, totalSeconds: 0 } });
    }

    // CORRECT duration
    const corrected = body.correctedSeconds ?? existing.accumulatedSeconds;
    const timer = await prisma.questionTimer.update({
      where: { id: existing.id },
      data: {
        accumulatedSeconds: corrected,
        lastResumedAt: existing.isRunning ? now : null,
      },
    });
    return ok({ timer: { ...timer, totalSeconds: corrected } });
  } catch (error) {
    return handleApiError(error);
  }
}
