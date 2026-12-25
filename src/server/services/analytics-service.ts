import { prisma } from "@/lib/prisma/client";
import { COMPLETED_STATUSES } from "@/server/services/sheet-progress-service";
import type { Difficulty, QuestionStatus } from "@prisma/client";

export interface UserAnalyticsData {
  summary: {
    totalQuestions: number;
    solvedQuestions: number;
    attemptedQuestions: number;
    remainingQuestions: number;
    masteredQuestions: number;
    revisionPending: number;
    dailyStreak: number;
  };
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
  }>;
  topicProgress: Array<{
    id: string;
    name: string;
    slug: string;
    total: number;
    solved: number;
    percentage: number;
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

export async function getUserAnalytics(userId: string): Promise<UserAnalyticsData> {
  const sixteenWeeksAgo = new Date();
  sixteenWeeksAgo.setUTCDate(sixteenWeeksAgo.getUTCDate() - 112);

  const [questions, progressRows, patterns, topics, activities] = await Promise.all([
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
      select: { questionId: true, status: true },
    }),
    prisma.pattern.findMany({ orderBy: { name: "asc" } }),
    prisma.topic.findMany({ orderBy: { name: "asc" } }),
    prisma.userActivity.findMany({
      where: {
        userId,
        createdAt: { gte: sixteenWeeksAgo },
      },
      select: { createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const statusMap = new Map<string, QuestionStatus>(
    progressRows.map((p) => [p.questionId, p.status])
  );

  let solvedQuestions = 0;
  let attemptedQuestions = 0;
  let masteredQuestions = 0;
  let revisionPending = 0;

  const diffCounts: Record<Difficulty, { total: number; solved: number }> = {
    EASY: { total: 0, solved: 0 },
    MEDIUM: { total: 0, solved: 0 },
    HARD: { total: 0, solved: 0 },
  };

  const patternTotals = new Map<string, { total: number; solved: number }>();
  const topicTotals = new Map<string, { total: number; solved: number }>();

  for (const q of questions) {
    const status = statusMap.get(q.id) ?? "NOT_STARTED";
    const isCompleted = COMPLETED_STATUSES.has(status);

    if (isCompleted) solvedQuestions += 1;
    if (status === "ATTEMPTED") attemptedQuestions += 1;
    if (status === "MASTERED") masteredQuestions += 1;
    if (status === "NEEDS_REVISION") revisionPending += 1;

    diffCounts[q.difficulty].total += 1;
    if (isCompleted) diffCounts[q.difficulty].solved += 1;

    for (const p of q.patterns) {
      const entry = patternTotals.get(p.patternId) ?? { total: 0, solved: 0 };
      entry.total += 1;
      if (isCompleted) entry.solved += 1;
      patternTotals.set(p.patternId, entry);
    }

    for (const t of q.topics) {
      const entry = topicTotals.get(t.topicId) ?? { total: 0, solved: 0 };
      entry.total += 1;
      if (isCompleted) entry.solved += 1;
      topicTotals.set(t.topicId, entry);
    }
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
      if (idx >= 0 && heatmap[idx]) {
        sum += heatmap[idx]!.count;
      }
    }
    weeklyActivity.push({ week: `W-${w + 1}`, count: sum });
  }

  return {
    summary: {
      totalQuestions: questions.length,
      solvedQuestions,
      attemptedQuestions,
      remainingQuestions: Math.max(0, questions.length - solvedQuestions),
      masteredQuestions,
      revisionPending,
      dailyStreak: computeDailyStreak(activityDatesIso),
    },
    difficultyDistribution: (["EASY", "MEDIUM", "HARD"] as Difficulty[]).map(
      (difficulty) => ({
        difficulty,
        total: diffCounts[difficulty].total,
        solved: diffCounts[difficulty].solved,
      })
    ),
    patternProgress: patterns.map((p) => {
      const stat = patternTotals.get(p.id) ?? { total: 0, solved: 0 };
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        total: stat.total,
        solved: stat.solved,
        percentage: stat.total === 0 ? 0 : Math.round((stat.solved / stat.total) * 100),
      };
    }),
    topicProgress: topics.map((t) => {
      const stat = topicTotals.get(t.id) ?? { total: 0, solved: 0 };
      return {
        id: t.id,
        name: t.name,
        slug: t.slug,
        total: stat.total,
        solved: stat.solved,
        percentage: stat.total === 0 ? 0 : Math.round((stat.solved / stat.total) * 100),
      };
    }),
    heatmap,
    weeklyActivity,
  };
}
