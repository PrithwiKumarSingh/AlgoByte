import { prisma } from "@/lib/prisma/client";
import { AppError } from "@/lib/utils/api-response";
import type {
  Difficulty,
  Prisma,
  RevisionFeedback,
  RevisionScheduleStatus,
} from "@prisma/client";

export const DEFAULT_REVISION_INTERVALS = [1, 3, 7, 15, 30] as const;

/**
 * Deterministic spaced repetition interval calculation (no AI).
 * - FORGOT_COMPLETELY -> 1 day
 * - REMEMBERED_PARTIALLY -> 3 days
 * - SOLVED_WITH_HINTS -> 3 days
 * - SOLVED_INDEPENDENTLY -> 7 days (advances to 15 days if already >= 7 days)
 * - MASTERED -> 30 days
 */
export function calculateNextRevisionInterval(
  feedback: RevisionFeedback,
  currentIntervalDays: number
): number {
  switch (feedback) {
    case "FORGOT_COMPLETELY":
      return 1;
    case "REMEMBERED_PARTIALLY":
      return 3;
    case "SOLVED_WITH_HINTS":
      return 3;
    case "SOLVED_INDEPENDENTLY":
      return currentIntervalDays >= 7 ? 15 : 7;
    case "MASTERED":
      return 30;
  }
}

/**
 * Computes a timezone-aware target date normalized to 09:00 in the user's timezone
 * (approximated via Intl offset so dates align cleanly with the user's local calendar day).
 */
export function computeNextReviewDate(
  fromDate: Date,
  intervalDays: number,
  timezone = "UTC"
): Date {
  const target = new Date(fromDate.getTime() + intervalDays * 86_400_000);
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(target);

    const year = Number(parts.find((p) => p.type === "year")?.value);
    const month = Number(parts.find((p) => p.type === "month")?.value);
    const day = Number(parts.find((p) => p.type === "day")?.value);
    if (year && month && day) {
      return new Date(Date.UTC(year, month - 1, day, 9, 0, 0));
    }
  } catch {
    // Fallback to UTC if invalid IANA timezone string
  }
  return new Date(
    Date.UTC(
      target.getUTCFullYear(),
      target.getUTCMonth(),
      target.getUTCDate(),
      9,
      0,
      0
    )
  );
}

export async function scheduleOrUpdateRevision(params: {
  userId: string;
  questionId: string;
  action: "SCHEDULE" | "RESCHEDULE" | "POSTPONE" | "SKIP" | "REMOVE";
  intervalDays?: number;
  nextReviewAt?: string;
  timezone?: string;
}) {
  const question = await prisma.question.findUnique({
    where: { id: params.questionId },
    select: { id: true },
  });
  if (!question) {
    throw new AppError("Question not found", 404, "NOT_FOUND");
  }

  const now = new Date();
  const tz = params.timezone || "UTC";

  if (params.action === "REMOVE") {
    const existing = await prisma.revisionSchedule.findUnique({
      where: {
        userId_questionId: {
          userId: params.userId,
          questionId: params.questionId,
        },
      },
    });
    if (!existing) return null;
    return prisma.revisionSchedule.update({
      where: { id: existing.id },
      data: { status: "REMOVED" },
    });
  }

  const existing = await prisma.revisionSchedule.findUnique({
    where: {
      userId_questionId: {
        userId: params.userId,
        questionId: params.questionId,
      },
    },
  });

  const interval = params.intervalDays ?? existing?.intervalDays ?? 1;
  let nextDate = params.nextReviewAt
    ? new Date(params.nextReviewAt)
    : computeNextReviewDate(now, interval, tz);

  let status: RevisionScheduleStatus = "SCHEDULED";
  if (params.action === "POSTPONE") {
    status = "POSTPONED";
    nextDate = params.nextReviewAt
      ? new Date(params.nextReviewAt)
      : computeNextReviewDate(now, params.intervalDays ?? 1, tz);
  } else if (params.action === "SKIP") {
    status = "SKIPPED";
    nextDate = computeNextReviewDate(now, interval, tz);
  }

  return prisma.revisionSchedule.upsert({
    where: {
      userId_questionId: {
        userId: params.userId,
        questionId: params.questionId,
      },
    },
    update: {
      nextReviewAt: nextDate,
      intervalDays: interval,
      status,
      timezone: tz,
    },
    create: {
      userId: params.userId,
      questionId: params.questionId,
      nextReviewAt: nextDate,
      intervalDays: interval,
      status,
      timezone: tz,
    },
  });
}

export async function completeRevisionWithFeedback(params: {
  userId: string;
  questionId: string;
  feedback: RevisionFeedback;
  durationSeconds: number;
  confidenceLevel?: number | null;
  notes?: string | null;
  timezone?: string;
  idempotencyKey?: string;
}) {
  // Idempotency guard: prevent duplicate revision events on concurrent/retried requests
  if (params.idempotencyKey) {
    const existingEvent = await prisma.revisionEvent.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
    });
    if (existingEvent) {
      return { event: existingEvent, deduplicated: true };
    }
  }

  const now = new Date();
  const tz = params.timezone || "UTC";

  return prisma.$transaction(async (tx) => {
    const currentSchedule = await tx.revisionSchedule.findUnique({
      where: {
        userId_questionId: {
          userId: params.userId,
          questionId: params.questionId,
        },
      },
    });

    const previousInterval = currentSchedule?.intervalDays ?? 1;
    const nextInterval = calculateNextRevisionInterval(
      params.feedback,
      previousInterval
    );
    const nextReviewAt = computeNextReviewDate(now, nextInterval, tz);

    const schedule = await tx.revisionSchedule.upsert({
      where: {
        userId_questionId: {
          userId: params.userId,
          questionId: params.questionId,
        },
      },
      update: {
        intervalDays: nextInterval,
        nextReviewAt,
        repetitionCount: { increment: 1 },
        lastReviewedAt: now,
        status: params.feedback === "MASTERED" ? "COMPLETED" : "SCHEDULED",
        timezone: tz,
      },
      create: {
        userId: params.userId,
        questionId: params.questionId,
        intervalDays: nextInterval,
        nextReviewAt,
        repetitionCount: 1,
        lastReviewedAt: now,
        status: params.feedback === "MASTERED" ? "COMPLETED" : "SCHEDULED",
        timezone: tz,
      },
    });

    const event = await tx.revisionEvent.create({
      data: {
        userId: params.userId,
        questionId: params.questionId,
        scheduleId: schedule.id,
        feedback: params.feedback,
        durationSeconds: params.durationSeconds,
        confidenceLevel: params.confidenceLevel ?? null,
        previousInterval,
        nextInterval,
        nextReviewAt,
        idempotencyKey: params.idempotencyKey ?? null,
        notes: params.notes ?? null,
      },
    });

    // Update UserProgress revision count and optional confidence
    await tx.userProgress.upsert({
      where: {
        userId_questionId: {
          userId: params.userId,
          questionId: params.questionId,
        },
      },
      update: {
        revisionCount: { increment: 1 },
        lastRevisedAt: now,
        ...(params.confidenceLevel !== undefined && params.confidenceLevel !== null
          ? { confidenceLevel: params.confidenceLevel }
          : {}),
        ...(params.feedback === "MASTERED" ? { status: "MASTERED" } : {}),
      },
      create: {
        userId: params.userId,
        questionId: params.questionId,
        status: params.feedback === "MASTERED" ? "MASTERED" : "SOLVED",
        revisionCount: 1,
        lastRevisedAt: now,
        confidenceLevel: params.confidenceLevel ?? null,
      },
    });

    if (params.confidenceLevel !== undefined && params.confidenceLevel !== null) {
      await tx.confidenceHistory.create({
        data: {
          userId: params.userId,
          questionId: params.questionId,
          confidenceLevel: params.confidenceLevel,
          source: "REVISION",
        },
      });
    }

    await tx.userActivity.create({
      data: {
        userId: params.userId,
        questionId: params.questionId,
        activityType: "REVISION_COMPLETED",
        metadata: {
          feedback: params.feedback,
          nextInterval,
          durationSeconds: params.durationSeconds,
        },
      },
    });

    return { event, schedule, deduplicated: false };
  });
}

export async function getRevisionDashboardData(
  userId: string,
  filters?: {
    sheetSlug?: string;
    topicSlug?: string;
    patternSlug?: string;
    difficulty?: Difficulty;
    confidenceLevel?: number;
  }
) {
  const questionFilter: Prisma.QuestionWhereInput = {};
  if (filters?.difficulty) questionFilter.difficulty = filters.difficulty;
  if (filters?.sheetSlug) {
    questionFilter.sheets = { some: { sheet: { slug: filters.sheetSlug } } };
  }
  if (filters?.topicSlug) {
    questionFilter.topics = { some: { topic: { slug: filters.topicSlug } } };
  }
  if (filters?.patternSlug) {
    questionFilter.patterns = { some: { pattern: { slug: filters.patternSlug } } };
  }

  const [schedules, events] = await Promise.all([
    prisma.revisionSchedule.findMany({
      where: {
        userId,
        status: { not: "REMOVED" },
        ...(Object.keys(questionFilter).length > 0
          ? { question: questionFilter }
          : {}),
      },
      include: {
        question: {
          include: {
            patterns: { include: { pattern: true } },
            topics: { include: { topic: true } },
            progress: { where: { userId }, take: 1 },
          },
        },
      },
      orderBy: { nextReviewAt: "asc" },
    }),
    prisma.revisionEvent.findMany({
      where: { userId },
      include: {
        question: { select: { id: true, title: true, slug: true, difficulty: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  const now = new Date();
  const startOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
  );
  const endOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59)
  );

  const filteredSchedules = filters?.confidenceLevel
    ? schedules.filter(
        (s) => s.question.progress[0]?.confidenceLevel === filters.confidenceLevel
      )
    : schedules;

  const overdue = filteredSchedules.filter(
    (s) => s.status !== "COMPLETED" && s.nextReviewAt < startOfToday
  );
  const today = filteredSchedules.filter(
    (s) =>
      s.status !== "COMPLETED" &&
      s.nextReviewAt >= startOfToday &&
      s.nextReviewAt <= endOfToday
  );
  const upcoming = filteredSchedules.filter(
    (s) => s.status !== "COMPLETED" && s.nextReviewAt > endOfToday
  );
  const completed = filteredSchedules.filter((s) => s.status === "COMPLETED");

  const patternDistribution = new Map<string, number>();
  const difficultyDistribution: Record<Difficulty, number> = {
    EASY: 0,
    MEDIUM: 0,
    HARD: 0,
  };

  for (const s of filteredSchedules) {
    difficultyDistribution[s.question.difficulty] += 1;
    for (const p of s.question.patterns) {
      patternDistribution.set(
        p.pattern.name,
        (patternDistribution.get(p.pattern.name) ?? 0) + 1
      );
    }
  }

  return {
    overdue,
    today,
    upcoming,
    completed,
    history: events,
    stats: {
      totalScheduled: filteredSchedules.length,
      overdueCount: overdue.length,
      todayCount: today.length,
      upcomingCount: upcoming.length,
      completedCount: completed.length,
      totalEvents: events.length,
      difficultyDistribution,
      patternDistribution: Array.from(patternDistribution.entries()).map(
        ([name, count]) => ({ name, count })
      ),
    },
  };
}
