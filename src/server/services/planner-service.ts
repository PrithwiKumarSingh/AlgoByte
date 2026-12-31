import { prisma } from "@/lib/prisma/client";
import { AppError } from "@/lib/utils/api-response";
import { COMPLETED_STATUSES } from "@/server/services/sheet-progress-service";
import type { PlanStatus, PlanTaskStatus, PlanTaskType } from "@prisma/client";

export interface PlanFeasibility {
  remainingUniqueQuestions: number;
  availableStudyDays: number;
  requiredDailyRate: number;
  configuredDailyNewTarget: number;
  isUnrealistic: boolean;
  warningMessage: string | null;
}

/**
 * Pure deterministic plan feasibility calculator.
 * Never counts duplicate canonical questions across multiple sheets.
 */
export function calculatePlanFeasibility(params: {
  uniqueQuestionIds: string[];
  solvedQuestionIds: ReadonlySet<string>;
  startDate: Date;
  targetDate: Date;
  restDays: number[];
  dailyNewTarget: number;
}): PlanFeasibility {
  const uniqueIds = new Set(params.uniqueQuestionIds);
  let remainingUniqueQuestions = 0;
  for (const id of uniqueIds) {
    if (!params.solvedQuestionIds.has(id)) {
      remainingUniqueQuestions += 1;
    }
  }

  const restSet = new Set(params.restDays);
  let availableStudyDays = 0;
  const cursor = new Date(
    Date.UTC(
      params.startDate.getUTCFullYear(),
      params.startDate.getUTCMonth(),
      params.startDate.getUTCDate()
    )
  );
  const end = new Date(
    Date.UTC(
      params.targetDate.getUTCFullYear(),
      params.targetDate.getUTCMonth(),
      params.targetDate.getUTCDate()
    )
  );

  while (cursor <= end && availableStudyDays < 3650) {
    if (!restSet.has(cursor.getUTCDay())) {
      availableStudyDays += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const requiredDailyRate =
    availableStudyDays <= 0
      ? remainingUniqueQuestions
      : Number((remainingUniqueQuestions / availableStudyDays).toFixed(2));

  const isUnrealistic =
    remainingUniqueQuestions > 0 &&
    (availableStudyDays <= 0 || requiredDailyRate > params.dailyNewTarget);

  const warningMessage = isUnrealistic
    ? `At ${params.dailyNewTarget} new question(s)/day across ${availableStudyDays} study day(s), you can cover ${
        availableStudyDays * params.dailyNewTarget
      } of ${remainingUniqueQuestions} remaining unique questions. Consider extending your target date or raising your daily target to ${Math.ceil(requiredDailyRate)}/day.`
    : null;

  return {
    remainingUniqueQuestions,
    availableStudyDays,
    requiredDailyRate,
    configuredDailyNewTarget: params.dailyNewTarget,
    isUnrealistic,
    warningMessage,
  };
}

export async function getPlannerDashboard(userId: string) {
  const [plan, tasks, progressRows] = await Promise.all([
    prisma.preparationPlan.findFirst({
      where: { userId, status: { in: ["ACTIVE", "PAUSED"] } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.preparationTask.findMany({
      where: { userId },
      include: {
        question: {
          select: { id: true, title: true, slug: true, difficulty: true },
        },
      },
      orderBy: [{ scheduledDate: "asc" }, { sortOrder: "asc" }],
    }),
    prisma.userProgress.findMany({
      where: { userId },
      select: { questionId: true, status: true },
    }),
  ]);

  const solvedIds = new Set(
    progressRows
      .filter((p) => COMPLETED_STATUSES.has(p.status))
      .map((p) => p.questionId)
  );

  let feasibility: PlanFeasibility | null = null;
  if (plan) {
    const sheetQuestions = await prisma.questionSheet.findMany({
      where:
        plan.selectedSheetIds.length > 0
          ? { sheetId: { in: plan.selectedSheetIds } }
          : { sheet: { isPublished: true, isArchived: false } },
      select: { questionId: true },
    });

    feasibility = calculatePlanFeasibility({
      uniqueQuestionIds: sheetQuestions.map((sq) => sq.questionId),
      solvedQuestionIds: solvedIds,
      startDate: plan.startDate,
      targetDate: plan.targetDate,
      restDays: plan.restDays,
      dailyNewTarget: plan.dailyNewTarget,
    });
  }

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  const missedTasks = tasks.filter(
    (t) =>
      t.status === "PENDING" && t.scheduledDate.toISOString().slice(0, 10) < todayStr
  );
  const todayTasks = tasks.filter(
    (t) => t.scheduledDate.toISOString().slice(0, 10) === todayStr
  );
  const upcomingTasks = tasks.filter(
    (t) => t.scheduledDate.toISOString().slice(0, 10) > todayStr
  );

  return {
    plan,
    feasibility,
    todayTasks,
    missedTasks,
    upcomingTasks,
    allTasks: tasks,
  };
}

export async function upsertPreparationPlan(
  userId: string,
  input: {
    id?: string;
    title: string;
    startDate: string;
    targetDate: string;
    interviewDate?: string | null;
    selectedSheetIds: string[];
    dailyStudyMinutes: number;
    dailyNewTarget: number;
    dailyRevisionTarget: number;
    preferredDays: number[];
    restDays: number[];
    difficultyOrder: string[];
    patternPriorities: string[];
    timezone: string;
    status?: PlanStatus;
  }
) {
  if (input.id) {
    const existing = await prisma.preparationPlan.findUnique({
      where: { id: input.id },
    });
    if (!existing || existing.userId !== userId) {
      throw new AppError("Preparation plan not found", 404, "NOT_FOUND");
    }
    return prisma.preparationPlan.update({
      where: { id: existing.id },
      data: {
        title: input.title,
        startDate: new Date(input.startDate),
        targetDate: new Date(input.targetDate),
        interviewDate: input.interviewDate ? new Date(input.interviewDate) : null,
        selectedSheetIds: input.selectedSheetIds,
        dailyStudyMinutes: input.dailyStudyMinutes,
        dailyNewTarget: input.dailyNewTarget,
        dailyRevisionTarget: input.dailyRevisionTarget,
        preferredDays: input.preferredDays,
        restDays: input.restDays,
        difficultyOrder: input.difficultyOrder,
        patternPriorities: input.patternPriorities,
        timezone: input.timezone,
        ...(input.status ? { status: input.status } : {}),
      },
    });
  }

  return prisma.preparationPlan.create({
    data: {
      userId,
      title: input.title,
      startDate: new Date(input.startDate),
      targetDate: new Date(input.targetDate),
      interviewDate: input.interviewDate ? new Date(input.interviewDate) : null,
      selectedSheetIds: input.selectedSheetIds,
      dailyStudyMinutes: input.dailyStudyMinutes,
      dailyNewTarget: input.dailyNewTarget,
      dailyRevisionTarget: input.dailyRevisionTarget,
      preferredDays: input.preferredDays,
      restDays: input.restDays,
      difficultyOrder: input.difficultyOrder,
      patternPriorities: input.patternPriorities,
      timezone: input.timezone,
    },
  });
}

/**
 * Deterministically generates today's new-question and revision tasks
 * from the active plan without duplicating canonical questions.
 */
export async function generateDailyPlanTasks(userId: string) {
  const plan = await prisma.preparationPlan.findFirst({
    where: { userId, status: "ACTIVE" },
    orderBy: { updatedAt: "desc" },
  });
  if (!plan) {
    throw new AppError("No active preparation plan found", 404, "NO_ACTIVE_PLAN");
  }

  const now = new Date();
  const todayStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
  );
  const todayEnd = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59)
  );

  const [existingToday, progressRows, dueRevisions, candidateLinks] =
    await Promise.all([
      prisma.preparationTask.findMany({
        where: {
          userId,
          scheduledDate: { gte: todayStart, lte: todayEnd },
        },
        select: { questionId: true, taskType: true },
      }),
      prisma.userProgress.findMany({
        where: { userId },
        select: { questionId: true, status: true },
      }),
      prisma.revisionSchedule.findMany({
        where: {
          userId,
          status: { in: ["SCHEDULED", "POSTPONED"] },
          nextReviewAt: { lte: todayEnd },
        },
        include: { question: { select: { id: true, title: true } } },
        orderBy: { nextReviewAt: "asc" },
        take: plan.dailyRevisionTarget,
      }),
      prisma.questionSheet.findMany({
        where:
          plan.selectedSheetIds.length > 0
            ? { sheetId: { in: plan.selectedSheetIds } }
            : { sheet: { isPublished: true, isArchived: false } },
        include: {
          question: {
            select: {
              id: true,
              title: true,
              difficulty: true,
              patterns: { select: { pattern: { select: { slug: true } } } },
            },
          },
        },
        orderBy: { position: "asc" },
      }),
    ]);

  const scheduledTodayQIds = new Set(
    existingToday.map((t) => t.questionId).filter(Boolean)
  );
  const solvedIds = new Set(
    progressRows
      .filter((p) => COMPLETED_STATUSES.has(p.status))
      .map((p) => p.questionId)
  );

  const createdTasks = [];
  let sortOrder = existingToday.length;

  // 1. Add due revision tasks
  for (const rev of dueRevisions) {
    if (scheduledTodayQIds.has(rev.questionId)) continue;
    scheduledTodayQIds.add(rev.questionId);
    const t = await prisma.preparationTask.create({
      data: {
        planId: plan.id,
        userId,
        questionId: rev.questionId,
        title: `Revise: ${rev.question.title}`,
        taskType: "REVISION",
        scheduledDate: todayStart,
        sortOrder: sortOrder++,
        estimatedMinutes: 20,
      },
    });
    createdTasks.push(t);
  }

  // 2. Add incomplete canonical questions respecting difficulty & pattern priorities
  const seenCanonical = new Set<string>();
  const candidates = [];
  for (const link of candidateLinks) {
    if (seenCanonical.has(link.question.id)) continue;
    seenCanonical.add(link.question.id);
    if (solvedIds.has(link.question.id)) continue;
    if (scheduledTodayQIds.has(link.question.id)) continue;
    candidates.push(link.question);
  }

  const prioritySet = new Set(plan.patternPriorities);
  candidates.sort((a, b) => {
    const aPat = a.patterns.some((p) => prioritySet.has(p.pattern.slug)) ? 0 : 1;
    const bPat = b.patterns.some((p) => prioritySet.has(p.pattern.slug)) ? 0 : 1;
    if (aPat !== bPat) return aPat - bPat;
    const aDiff = plan.difficultyOrder.indexOf(a.difficulty);
    const bDiff = plan.difficultyOrder.indexOf(b.difficulty);
    return (aDiff === -1 ? 99 : aDiff) - (bDiff === -1 ? 99 : bDiff);
  });

  for (const q of candidates.slice(0, plan.dailyNewTarget)) {
    const t = await prisma.preparationTask.create({
      data: {
        planId: plan.id,
        userId,
        questionId: q.id,
        title: q.title,
        taskType: "NEW_QUESTION",
        scheduledDate: todayStart,
        sortOrder: sortOrder++,
        estimatedMinutes: q.difficulty === "HARD" ? 45 : 30,
      },
    });
    createdTasks.push(t);
  }

  return createdTasks;
}

export async function createCustomTask(
  userId: string,
  input: {
    planId?: string | null;
    questionId?: string | null;
    title: string;
    taskType: PlanTaskType;
    scheduledDate: string;
    estimatedMinutes: number;
    notes?: string | null;
  }
) {
  return prisma.preparationTask.create({
    data: {
      userId,
      planId: input.planId ?? null,
      questionId: input.questionId ?? null,
      title: input.title,
      taskType: input.taskType,
      scheduledDate: new Date(input.scheduledDate),
      estimatedMinutes: input.estimatedMinutes,
      notes: input.notes ?? null,
    },
  });
}

export async function patchTaskForUser(
  userId: string,
  taskId: string,
  patch: {
    status?: PlanTaskStatus;
    scheduledDate?: string;
    sortOrder?: number;
    notes?: string | null;
  }
) {
  const existing = await prisma.preparationTask.findUnique({ where: { id: taskId } });
  if (!existing || existing.userId !== userId) {
    throw new AppError("Task not found", 404, "NOT_FOUND");
  }

  return prisma.preparationTask.update({
    where: { id: taskId },
    data: {
      ...(patch.status
        ? {
            status: patch.status,
            completedAt: patch.status === "COMPLETED" ? new Date() : null,
          }
        : {}),
      ...(patch.scheduledDate
        ? { scheduledDate: new Date(patch.scheduledDate) }
        : {}),
      ...(patch.sortOrder !== undefined ? { sortOrder: patch.sortOrder } : {}),
      ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
    },
  });
}

export async function rescheduleMissedTasksToToday(userId: string) {
  const now = new Date();
  const todayStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
  );

  const result = await prisma.preparationTask.updateMany({
    where: {
      userId,
      status: "PENDING",
      scheduledDate: { lt: todayStart },
    },
    data: {
      scheduledDate: todayStart,
    },
  });

  return { rescheduledCount: result.count };
}
