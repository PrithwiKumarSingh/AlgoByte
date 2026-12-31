import { prisma } from "@/lib/prisma/client";
import { AppError } from "@/lib/utils/api-response";
import { COMPLETED_STATUSES } from "@/server/services/sheet-progress-service";
import type { Difficulty, GoalStatus, GoalType } from "@prisma/client";

export async function listGoalsWithRealProgress(userId: string) {
  const [goals, progressRows, revisionCount, sheetLinks, patternLinks] =
    await Promise.all([
      prisma.preparationGoal.findMany({
        where: { userId, status: { not: "ARCHIVED" } },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      }),
      prisma.userProgress.findMany({
        where: { userId },
        include: { question: { select: { difficulty: true } } },
      }),
      prisma.revisionEvent.count({ where: { userId } }),
      prisma.questionSheet.findMany({
        select: { sheetId: true, questionId: true },
      }),
      prisma.questionPattern.findMany({
        select: { patternId: true, questionId: true },
      }),
    ]);

  const solvedSet = new Set(
    progressRows
      .filter((p) => COMPLETED_STATUSES.has(p.status))
      .map((p) => p.questionId)
  );

  return goals.map((goal) => {
    let currentCount = 0;

    if (goal.goalType === "SHEET_COMPLETION" && goal.targetSheetId) {
      const sheetQIds = new Set(
        sheetLinks
          .filter((sl) => sl.sheetId === goal.targetSheetId)
          .map((sl) => sl.questionId)
      );
      for (const qId of sheetQIds) {
        if (solvedSet.has(qId)) currentCount += 1;
      }
    } else if (goal.goalType === "PATTERN_COMPLETION" && goal.targetPatternId) {
      const patQIds = new Set(
        patternLinks
          .filter((pl) => pl.patternId === goal.targetPatternId)
          .map((pl) => pl.questionId)
      );
      for (const qId of patQIds) {
        if (solvedSet.has(qId)) currentCount += 1;
      }
    } else if (goal.goalType === "DIFFICULTY_TARGET" && goal.targetDifficulty) {
      currentCount = progressRows.filter(
        (p) =>
          COMPLETED_STATUSES.has(p.status) &&
          p.question.difficulty === goal.targetDifficulty
      ).length;
    } else if (goal.title.toLowerCase().includes("revis")) {
      currentCount = revisionCount;
    } else {
      currentCount = solvedSet.size;
    }

    const percentage = Math.min(
      100,
      goal.targetCount === 0
        ? 0
        : Math.round((currentCount / goal.targetCount) * 100)
    );

    return {
      ...goal,
      currentCount,
      percentage,
    };
  });
}

export async function createGoalForUser(
  userId: string,
  input: {
    title: string;
    goalType: GoalType;
    targetCount: number;
    targetSheetId?: string | null;
    targetPatternId?: string | null;
    targetDifficulty?: Difficulty | null;
    daysPerWeek?: number | null;
    deadline?: string | null;
  }
) {
  return prisma.preparationGoal.create({
    data: {
      userId,
      title: input.title,
      goalType: input.goalType,
      targetCount: input.targetCount,
      targetSheetId: input.targetSheetId ?? null,
      targetPatternId: input.targetPatternId ?? null,
      targetDifficulty: input.targetDifficulty ?? null,
      daysPerWeek: input.daysPerWeek ?? null,
      deadline: input.deadline ? new Date(input.deadline) : null,
    },
  });
}

export async function patchGoalForUser(
  userId: string,
  goalId: string,
  patch: {
    title?: string;
    targetCount?: number;
    status?: GoalStatus;
    deadline?: string | null;
  }
) {
  const existing = await prisma.preparationGoal.findUnique({ where: { id: goalId } });
  if (!existing || existing.userId !== userId) {
    throw new AppError("Goal not found", 404, "NOT_FOUND");
  }

  return prisma.preparationGoal.update({
    where: { id: goalId },
    data: {
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.targetCount !== undefined ? { targetCount: patch.targetCount } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.deadline !== undefined
        ? { deadline: patch.deadline ? new Date(patch.deadline) : null }
        : {}),
    },
  });
}
