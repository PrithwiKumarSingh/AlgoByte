import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const period = req.nextUrl.searchParams.get("period") === "monthly" ? "monthly" : "weekly";
    const days = period === "monthly" ? 30 : 7;

    const now = new Date();
    const start = new Date(now.getTime() - days * 86_400_000);
    const prevStart = new Date(start.getTime() - days * 86_400_000);

    const [solvedNow, solvedPrev, revisionsNow, attemptsNow, mistakesNow, goalsDone] =
      await Promise.all([
        prisma.userProgress.count({
          where: { userId: user.id, solvedAt: { gte: start, lte: now } },
        }),
        prisma.userProgress.count({
          where: { userId: user.id, solvedAt: { gte: prevStart, lt: start } },
        }),
        prisma.revisionEvent.count({
          where: { userId: user.id, createdAt: { gte: start, lte: now } },
        }),
        prisma.questionAttempt.findMany({
          where: { userId: user.id, createdAt: { gte: start, lte: now } },
          select: { durationSeconds: true },
        }),
        prisma.mistake.count({
          where: { userId: user.id, createdAt: { gte: start, lte: now } },
        }),
        prisma.preparationGoal.count({
          where: {
            userId: user.id,
            status: "COMPLETED",
            updatedAt: { gte: start, lte: now },
          },
        }),
      ]);

    const totalMinutes = Math.round(
      attemptsNow.reduce((s, a) => s + a.durationSeconds, 0) / 60
    );

    return ok({
      period,
      range: { start: start.toISOString(), end: now.toISOString() },
      metrics: {
        questionsSolved: solvedNow,
        previousPeriodSolved: solvedPrev,
        revisionsCompleted: revisionsNow,
        recordedMinutes: totalMinutes,
        mistakesLogged: mistakesNow,
        goalsAchieved: goalsDone,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
