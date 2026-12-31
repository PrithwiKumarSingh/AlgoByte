import { prisma } from "@/lib/prisma/client";
import { COMPLETED_STATUSES } from "@/server/services/sheet-progress-service";
import type { Difficulty } from "@prisma/client";

export interface ScoredRecommendation {
  questionId: string;
  title: string;
  slug: string;
  difficulty: Difficulty;
  score: number;
  reasons: string[];
  patterns: string[];
}

/**
 * Pure deterministic recommendation scoring (no AI):
 * - +50 if overdue for spaced repetition revision
 * - +35 if user has low confidence (<= 2) on this question or its pattern
 * - +25 if incomplete and belongs to user's active plan/selected sheets
 * - +15 if EASY/MEDIUM foundational progression
 */
export function scoreQuestionCandidate(params: {
  questionId: string;
  title: string;
  slug: string;
  difficulty: Difficulty;
  patterns: string[];
  isSolved: boolean;
  isOverdueRevision: boolean;
  confidenceLevel: number | null;
  weakPatterns: ReadonlySet<string>;
  inSelectedPlan: boolean;
}): ScoredRecommendation | null {
  let score = 0;
  const reasons: string[] = [];

  if (params.isOverdueRevision) {
    score += 50;
    reasons.push("This question is due for revision.");
  }

  if (params.confidenceLevel !== null && params.confidenceLevel <= 2) {
    score += 35;
    reasons.push("Your recorded confidence on this question is low.");
  } else {
    const weakMatch = params.patterns.find((p) => params.weakPatterns.has(p));
    if (weakMatch && !params.isSolved) {
      score += 30;
      reasons.push(`Your confidence in ${weakMatch} is low.`);
    }
  }

  if (!params.isSolved && params.inSelectedPlan) {
    score += 25;
    reasons.push("This question belongs to your current preparation plan.");
  }

  if (!params.isSolved && params.difficulty !== "HARD") {
    score += 15;
    reasons.push("Good difficulty progression for daily practice.");
  }

  if (score === 0) return null;

  return {
    questionId: params.questionId,
    title: params.title,
    slug: params.slug,
    difficulty: params.difficulty,
    score,
    reasons,
    patterns: params.patterns,
  };
}

export async function getRuleBasedRecommendations(userId: string, limit = 8) {
  const now = new Date();
  const [questions, progressRows, overdueRevs, activePlan] = await Promise.all([
    prisma.question.findMany({
      take: 250,
      include: {
        patterns: { include: { pattern: { select: { name: true } } } },
        sheets: { select: { sheetId: true } },
      },
    }),
    prisma.userProgress.findMany({
      where: { userId },
      select: { questionId: true, status: true, confidenceLevel: true },
    }),
    prisma.revisionSchedule.findMany({
      where: {
        userId,
        status: { in: ["SCHEDULED", "POSTPONED"] },
        nextReviewAt: { lte: now },
      },
      select: { questionId: true },
    }),
    prisma.preparationPlan.findFirst({
      where: { userId, status: "ACTIVE" },
      select: { selectedSheetIds: true },
    }),
  ]);

  const progressMap = new Map(progressRows.map((p) => [p.questionId, p]));
  const overdueSet = new Set(overdueRevs.map((r) => r.questionId));
  const selectedSheets = new Set(activePlan?.selectedSheetIds ?? []);

  // Determine weak patterns (average confidence <= 2.5 or < 30% solved)
  const patternStats = new Map<string, { confSum: number; confCount: number }>();
  for (const q of questions) {
    const prog = progressMap.get(q.id);
    if (prog?.confidenceLevel) {
      for (const p of q.patterns) {
        const entry = patternStats.get(p.pattern.name) ?? {
          confSum: 0,
          confCount: 0,
        };
        entry.confSum += prog.confidenceLevel;
        entry.confCount += 1;
        patternStats.set(p.pattern.name, entry);
      }
    }
  }
  const weakPatterns = new Set<string>();
  for (const [name, stat] of patternStats.entries()) {
    if (stat.confCount > 0 && stat.confSum / stat.confCount <= 2.5) {
      weakPatterns.add(name);
    }
  }

  const scored: ScoredRecommendation[] = [];
  for (const q of questions) {
    const prog = progressMap.get(q.id);
    const isSolved = prog ? COMPLETED_STATUSES.has(prog.status) : false;
    const inPlan =
      selectedSheets.size === 0 ||
      q.sheets.some((s) => selectedSheets.has(s.sheetId));

    const item = scoreQuestionCandidate({
      questionId: q.id,
      title: q.title,
      slug: q.slug,
      difficulty: q.difficulty,
      patterns: q.patterns.map((p) => p.pattern.name),
      isSolved,
      isOverdueRevision: overdueSet.has(q.id),
      confidenceLevel: prog?.confidenceLevel ?? null,
      weakPatterns,
      inSelectedPlan: inPlan,
    });
    if (item) scored.push(item);
  }

  scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return scored.slice(0, limit);
}

/**
 * Deterministic Question of the Day (consistent throughout the user's local day).
 */
export async function getQuestionOfTheDay(userId: string, timezone = "UTC") {
  let localDate = new Date().toISOString().slice(0, 10);
  try {
    localDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    // Fallback to UTC date
  }

  const [questions, progressRows] = await Promise.all([
    prisma.question.findMany({
      orderBy: { id: "asc" },
      select: {
        id: true,
        title: true,
        slug: true,
        difficulty: true,
        problemUrl: true,
        patterns: { include: { pattern: { select: { name: true } } } },
      },
    }),
    prisma.userProgress.findMany({
      where: { userId },
      select: { questionId: true, status: true },
    }),
  ]);

  if (questions.length === 0) return null;

  const solvedSet = new Set(
    progressRows
      .filter((p) => COMPLETED_STATUSES.has(p.status))
      .map((p) => p.questionId)
  );
  const unsolved = questions.filter((q) => !solvedSet.has(q.id));
  const pool = unsolved.length > 0 ? unsolved : questions;

  // Simple deterministic FNV-1a hash of userId + localDate
  const seed = `${userId}:${localDate}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = Math.abs(hash) % pool.length;
  const chosen = pool[index]!;

  return {
    date: localDate,
    id: chosen.id,
    title: chosen.title,
    slug: chosen.slug,
    difficulty: chosen.difficulty,
    problemUrl: chosen.problemUrl,
    patterns: chosen.patterns.map((p) => p.pattern.name),
    isSolved: solvedSet.has(chosen.id),
  };
}
