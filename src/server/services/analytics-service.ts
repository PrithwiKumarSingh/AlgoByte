import { prisma } from "@/lib/prisma/client";
import { COMPLETED_STATUSES } from "@/server/services/sheet-progress-service";
import type { Difficulty, MistakeCategory, QuestionStatus } from "@prisma/client";

export interface UserAnalyticsData {
  summary: {
    totalQuestions: number;
    solvedQuestions: number;
    attemptedQuestions: number;
    remainingQuestions: number;
    masteredQuestions: number;
    revisionPending: number;
    dailyStreak: number;
    longestStreak: number;
    activeDays: number;
  };
  performance: {
    totalAttempts: number;
    averageSolvingMinutes: number;
    medianSolvingMinutes: number;
    independentSolveRate: number;
    hintDependencyRate: number;
  };
  revisionStats: {
    totalCompletedRevisions: number;
    overdueRevisions: number;
    recallSuccessRate: number;
  };
  errorBookStats: {
    totalMistakes: number;
    unresolvedMistakes: number;
    topCategories: Array<{ category: MistakeCategory; count: number }>;
  };
  confidenceDistribution: Array<{ level: number; count: number }>;
  difficultyDistribution: Array<{
    difficulty: Difficulty;
    total: number;
    solved: number;
  }>;
  patternProgress: Array<{
    id: string;
    name: string;
    slug: string;
    total: number;
    solved: number;
    percentage: number;
    masteryScore: number;
  }>;
  topicProgress: Array<{
    id: string;
    name: string;
    slug: string;
    total: number;
    solved: number;
    percentage: number;
  }>;
  readiness: {
    patternCoveragePct: number;
    avgConfidencePct: number;
    completedMocks: number;
  };
  achievements: Array<{
    key: string;
    title: string;
    description: string;
    unlockedAt: string;
  }>;
  heatmap: Array<{
    date: string;
    count: number;
  }>;
  weeklyActivity: Array<{
    week: string;
    count: number;
  }>;
}

export function computeDailyStreak(activityDatesIso: string[]): number {
  if (activityDatesIso.length === 0) return 0;

  const uniqueDays = Array.from(
    new Set(activityDatesIso.map((d) => d.slice(0, 10)))
  ).sort((a, b) => b.localeCompare(a));

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const yesterday = new Date(today);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  if (uniqueDays[0] !== todayStr && uniqueDays[0] !== yesterdayStr) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(`${uniqueDays[i - 1]}T00:00:00Z`);
    const curr = new Date(`${uniqueDays[i]}T00:00:00Z`);
    const diffDays = Math.round((prev.getTime() - curr.getTime()) / 86400000);
    if (diffDays === 1) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function computeLongestStreak(activityDatesIso: string[]): number {
  if (activityDatesIso.length === 0) return 0;
  const days = Array.from(new Set(activityDatesIso.map((d) => d.slice(0, 10)))).sort();
  let best = 1;
  let curr = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(`${days[i - 1]}T00:00:00Z`);
    const next = new Date(`${days[i]}T00:00:00Z`);
    if (Math.round((next.getTime() - prev.getTime()) / 86400000) === 1) {
      curr += 1;
      if (curr > best) best = curr;
    } else {
      curr = 1;
    }
  }
  return best;
}

/**
 * Explainable pattern mastery formula (not an objectively verified skill score):
 * masteryScore = round(0.5 * completionPct + 0.3 * avgConfidencePct + 0.2 * independentRate)
 */
export function calculatePatternMastery(params: {
  completionPct: number;
  avgConfidence: number;
  independentRate: number;
}): number {
  const confPct = (params.avgConfidence / 5) * 100;
  return Math.min(
    100,
    Math.round(
      0.5 * params.completionPct + 0.3 * confPct + 0.2 * params.independentRate
    )
  );
}

const ACHIEVEMENT_DEFS = [
  {
    key: "FIRST_SOLVED",
    title: "First Step",
    description: "Solved your first DSA question.",
    category: "PROGRESS",
    threshold: 1,
  },
  {
    key: "FIFTY_SOLVED",
    title: "Half Century",
    description: "Solved 50 distinct DSA questions.",
    category: "PROGRESS",
    threshold: 50,
  },
  {
    key: "HUNDRED_SOLVED",
    title: "Centurion",
    description: "Solved 100 distinct DSA questions.",
    category: "PROGRESS",
    threshold: 100,
  },
  {
    key: "SEVEN_DAY_STREAK",
    title: "Consistent Builder",
    description: "Maintained a 7-day preparation streak.",
    category: "STREAK",
    threshold: 7,
  },
  {
    key: "FIRST_MOCK_INTERVIEW",
    title: "Interview Ready",
    description: "Completed your first self-assessed mock interview.",
    category: "INTERVIEW",
    threshold: 1,
  },
] as const;

export async function getUserAnalytics(userId: string): Promise<UserAnalyticsData> {
  const sixteenWeeksAgo = new Date();
  sixteenWeeksAgo.setUTCDate(sixteenWeeksAgo.getUTCDate() - 112);
  const now = new Date();

  const [
    questions,
    progressRows,
    patterns,
    topics,
    activities,
    attempts,
    revisionEvents,
    overdueRevisions,
    mistakes,
    completedMocks,
  ] = await Promise.all([
    prisma.question.findMany({
      select: {
        id: true,
        difficulty: true,
        patterns: { select: { patternId: true } },
        topics: { select: { topicId: true } },
      },
    }),
    prisma.userProgress.findMany({
      where: { userId },
      select: { questionId: true, status: true, confidenceLevel: true },
    }),
    prisma.pattern.findMany({ orderBy: { name: "asc" } }),
    prisma.topic.findMany({ orderBy: { name: "asc" } }),
    prisma.userActivity.findMany({
      where: { userId, createdAt: { gte: sixteenWeeksAgo } },
      select: { createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.questionAttempt.findMany({
      where: { userId },
      select: { durationSeconds: true, outcome: true, hintsUsed: true },
    }),
    prisma.revisionEvent.findMany({
      where: { userId },
      select: { feedback: true },
    }),
    prisma.revisionSchedule.count({
      where: {
        userId,
        status: { in: ["SCHEDULED", "POSTPONED"] },
        nextReviewAt: { lt: now },
      },
    }),
    prisma.mistake.findMany({
      where: { userId },
      select: { category: true, isResolved: true, occurrenceCount: true },
    }),
    prisma.mockInterview.count({
      where: { userId, status: "COMPLETED" },
    }),
  ]);

  const progressMap = new Map(progressRows.map((p) => [p.questionId, p]));

  let solvedQuestions = 0;
  let attemptedQuestions = 0;
  let masteredQuestions = 0;
  let revisionPending = 0;
  const confBuckets = new Map<number, number>([
    [1, 0],
    [2, 0],
    [3, 0],
    [4, 0],
    [5, 0],
  ]);

  const diffCounts: Record<Difficulty, { total: number; solved: number }> = {
    EASY: { total: 0, solved: 0 },
    MEDIUM: { total: 0, solved: 0 },
    HARD: { total: 0, solved: 0 },
  };

  const patternTotals = new Map<
    string,
    { total: number; solved: number; confSum: number; confCount: number }
  >();
  const topicTotals = new Map<string, { total: number; solved: number }>();

  for (const q of questions) {
    const prog = progressMap.get(q.id);
    const status: QuestionStatus = prog?.status ?? "NOT_STARTED";
    const isCompleted = COMPLETED_STATUSES.has(status);

    if (isCompleted) solvedQuestions += 1;
    if (status === "ATTEMPTED") attemptedQuestions += 1;
    if (status === "MASTERED") masteredQuestions += 1;
    if (status === "NEEDS_REVISION") revisionPending += 1;

    if (prog?.confidenceLevel && confBuckets.has(prog.confidenceLevel)) {
      confBuckets.set(
        prog.confidenceLevel,
        (confBuckets.get(prog.confidenceLevel) ?? 0) + 1
      );
    }

    diffCounts[q.difficulty].total += 1;
    if (isCompleted) diffCounts[q.difficulty].solved += 1;

    for (const p of q.patterns) {
      const entry = patternTotals.get(p.patternId) ?? {
        total: 0,
        solved: 0,
        confSum: 0,
        confCount: 0,
      };
      entry.total += 1;
      if (isCompleted) entry.solved += 1;
      if (prog?.confidenceLevel) {
        entry.confSum += prog.confidenceLevel;
        entry.confCount += 1;
      }
      patternTotals.set(p.patternId, entry);
    }

    for (const t of q.topics) {
      const entry = topicTotals.get(t.topicId) ?? { total: 0, solved: 0 };
      entry.total += 1;
      if (isCompleted) entry.solved += 1;
      topicTotals.set(t.topicId, entry);
    }
  }

  // Performance analytics
  const durations = attempts
    .map((a) => Math.round(a.durationSeconds / 60))
    .sort((a, b) => a - b);
  const averageSolvingMinutes =
    durations.length === 0
      ? 0
      : Math.round(durations.reduce((s, d) => s + d, 0) / durations.length);
  const medianSolvingMinutes =
    durations.length === 0 ? 0 : durations[Math.floor(durations.length / 2)]!;
  const independentCount = attempts.filter(
    (a) => a.outcome === "SOLVED_INDEPENDENTLY"
  ).length;
  const independentSolveRate =
    attempts.length === 0
      ? 0
      : Math.round((independentCount / attempts.length) * 100);
  const hintCount = attempts.filter((a) => a.hintsUsed).length;
  const hintDependencyRate =
    attempts.length === 0 ? 0 : Math.round((hintCount / attempts.length) * 100);

  // Revision analytics
  const recallSuccessCount = revisionEvents.filter(
    (e) =>
      e.feedback === "SOLVED_INDEPENDENTLY" || e.feedback === "MASTERED"
  ).length;
  const recallSuccessRate =
    revisionEvents.length === 0
      ? 0
      : Math.round((recallSuccessCount / revisionEvents.length) * 100);

  // Error book analytics
  const catMap = new Map<MistakeCategory, number>();
  let unresolvedMistakes = 0;
  for (const m of mistakes) {
    if (!m.isResolved) unresolvedMistakes += 1;
    catMap.set(m.category, (catMap.get(m.category) ?? 0) + m.occurrenceCount);
  }

  const dayCountMap = new Map<string, number>();
  const activityDatesIso: string[] = [];
  for (const act of activities) {
    const iso = act.createdAt.toISOString();
    activityDatesIso.push(iso);
    const day = iso.slice(0, 10);
    dayCountMap.set(day, (dayCountMap.get(day) ?? 0) + 1);
  }

  const heatmap: Array<{ date: string; count: number }> = [];
  for (let d = 111; d >= 0; d--) {
    const dt = new Date();
    dt.setUTCDate(dt.getUTCDate() - d);
    const key = dt.toISOString().slice(0, 10);
    heatmap.push({ date: key, count: dayCountMap.get(key) ?? 0 });
  }

  const weeklyActivity: Array<{ week: string; count: number }> = [];
  for (let w = 7; w >= 0; w--) {
    let sum = 0;
    for (let d = 0; d < 7; d++) {
      const idx = heatmap.length - 1 - (w * 7 + d);
      if (idx >= 0 && heatmap[idx]) sum += heatmap[idx]!.count;
    }
    weeklyActivity.push({ week: `W-${w + 1}`, count: sum });
  }

  const dailyStreak = computeDailyStreak(activityDatesIso);
  const longestStreak = computeLongestStreak(activityDatesIso);

  // Idempotent achievements persistence
  for (const def of ACHIEVEMENT_DEFS) {
    const earned =
      (def.category === "PROGRESS" && solvedQuestions >= def.threshold) ||
      (def.category === "STREAK" && longestStreak >= def.threshold) ||
      (def.category === "INTERVIEW" && completedMocks >= def.threshold);

    if (earned) {
      const ach = await prisma.achievement.upsert({
        where: { key: def.key },
        update: {},
        create: {
          key: def.key,
          title: def.title,
          description: def.description,
          category: def.category,
          threshold: def.threshold,
        },
      });
      await prisma.userAchievement.upsert({
        where: {
          userId_achievementId: { userId, achievementId: ach.id },
        },
        update: {},
        create: { userId, achievementId: ach.id },
      });
    }
  }

  const userAchievements = await prisma.userAchievement.findMany({
    where: { userId },
    include: { achievement: true },
    orderBy: { unlockedAt: "desc" },
  });

  const patternProgress = patterns.map((p) => {
    const stat = patternTotals.get(p.id) ?? {
      total: 0,
      solved: 0,
      confSum: 0,
      confCount: 0,
    };
    const percentage =
      stat.total === 0 ? 0 : Math.round((stat.solved / stat.total) * 100);
    const avgConf =
      stat.confCount === 0 ? 0 : stat.confSum / stat.confCount;
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      total: stat.total,
      solved: stat.solved,
      percentage,
      masteryScore: calculatePatternMastery({
        completionPct: percentage,
        avgConfidence: avgConf,
        independentRate: independentSolveRate,
      }),
    };
  });

  const coveredPatterns = patternProgress.filter((p) => p.solved > 0).length;
  const patternCoveragePct =
    patterns.length === 0
      ? 0
      : Math.round((coveredPatterns / patterns.length) * 100);

  const confEntries = progressRows
    .map((p) => p.confidenceLevel)
    .filter((v): v is number => v !== null);
  const avgConfidencePct =
    confEntries.length === 0
      ? 0
      : Math.round(
          (confEntries.reduce((s, c) => s + c, 0) / confEntries.length / 5) * 100
        );

  return {
    summary: {
      totalQuestions: questions.length,
      solvedQuestions,
      attemptedQuestions,
      remainingQuestions: Math.max(0, questions.length - solvedQuestions),
      masteredQuestions,
      revisionPending,
      dailyStreak,
      longestStreak,
      activeDays: dayCountMap.size,
    },
    performance: {
      totalAttempts: attempts.length,
      averageSolvingMinutes,
      medianSolvingMinutes,
      independentSolveRate,
      hintDependencyRate,
    },
    revisionStats: {
      totalCompletedRevisions: revisionEvents.length,
      overdueRevisions,
      recallSuccessRate,
    },
    errorBookStats: {
      totalMistakes: mistakes.length,
      unresolvedMistakes,
      topCategories: Array.from(catMap.entries())
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
    },
    confidenceDistribution: Array.from(confBuckets.entries()).map(
      ([level, count]) => ({ level, count })
    ),
    difficultyDistribution: (["EASY", "MEDIUM", "HARD"] as Difficulty[]).map(
      (difficulty) => ({
        difficulty,
        total: diffCounts[difficulty].total,
        solved: diffCounts[difficulty].solved,
      })
    ),
    patternProgress,
    topicProgress: topics.map((t) => {
      const stat = topicTotals.get(t.id) ?? { total: 0, solved: 0 };
      return {
        id: t.id,
        name: t.name,
        slug: t.slug,
        total: stat.total,
        solved: stat.solved,
        percentage:
          stat.total === 0 ? 0 : Math.round((stat.solved / stat.total) * 100),
      };
    }),
    readiness: {
      patternCoveragePct,
      avgConfidencePct,
      completedMocks,
    },
    achievements: userAchievements.map((ua) => ({
      key: ua.achievement.key,
      title: ua.achievement.title,
      description: ua.achievement.description,
      unlockedAt: ua.unlockedAt.toISOString(),
    })),
    heatmap,
    weeklyActivity,
  };
}
