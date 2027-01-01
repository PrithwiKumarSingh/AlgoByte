import { prisma } from "@/lib/prisma/client";
import type { Difficulty } from "@prisma/client";

export interface ComparableSheetInput {
  id: string;
  name: string;
  slug: string;
  questionIds: string[];
}

export function compareSheetQuestionSets(sheets: ComparableSheetInput[]) {
  const sheetSets = sheets.map((s) => ({
    ...s,
    set: new Set(s.questionIds),
  }));

  const allDistinct = new Set<string>();
  for (const s of sheetSets) {
    for (const qId of s.set) {
      allDistinct.add(qId);
    }
  }

  const commonIds: string[] = [];
  for (const qId of allDistinct) {
    if (sheetSets.every((s) => s.set.has(qId))) {
      commonIds.push(qId);
    }
  }

  const perSheet = sheetSets.map((s) => {
    const uniqueIds: string[] = [];
    for (const qId of s.set) {
      const inOthers = sheetSets.some(
        (other) => other.id !== s.id && other.set.has(qId)
      );
      if (!inOthers) uniqueIds.push(qId);
    }
    return {
      id: s.id,
      name: s.name,
      slug: s.slug,
      totalQuestions: s.set.size,
      uniqueQuestionIds: uniqueIds,
      uniqueCount: uniqueIds.length,
    };
  });

  const combinedDistinctCount = allDistinct.size;
  const overlapPercentage =
    combinedDistinctCount === 0
      ? 0
      : Math.round((commonIds.length / combinedDistinctCount) * 100);

  return {
    combinedDistinctIds: Array.from(allDistinct),
    combinedDistinctCount,
    commonIds,
    commonCount: commonIds.length,
    overlapPercentage,
    perSheet,
  };
}

export async function compareAccessibleSheets(
  userId: string,
  sheetSlugs: string[]
) {
  const sheets = await prisma.sheet.findMany({
    where: {
      slug: { in: sheetSlugs },
      isArchived: false,
      OR: [{ isPublished: true }, { ownerId: userId }],
    },
    include: {
      questions: {
        include: {
          question: {
            select: {
              id: true,
              title: true,
              slug: true,
              difficulty: true,
              patterns: { include: { pattern: { select: { name: true } } } },
              topics: { include: { topic: { select: { name: true } } } },
            },
          },
        },
      },
    },
  });

  const comparison = compareSheetQuestionSets(
    sheets.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      questionIds: s.questions.map((q) => q.questionId),
    }))
  );

  const questionMap = new Map<
    string,
    {
      id: string;
      title: string;
      slug: string;
      difficulty: Difficulty;
      patterns: string[];
      topics: string[];
    }
  >();

  for (const s of sheets) {
    for (const qs of s.questions) {
      if (!questionMap.has(qs.question.id)) {
        questionMap.set(qs.question.id, {
          id: qs.question.id,
          title: qs.question.title,
          slug: qs.question.slug,
          difficulty: qs.question.difficulty,
          patterns: qs.question.patterns.map((p) => p.pattern.name),
          topics: qs.question.topics.map((t) => t.topic.name),
        });
      }
    }
  }

  const difficultyDistribution: Record<Difficulty, number> = {
    EASY: 0,
    MEDIUM: 0,
    HARD: 0,
  };
  for (const qId of comparison.combinedDistinctIds) {
    const q = questionMap.get(qId);
    if (q) difficultyDistribution[q.difficulty] += 1;
  }

  return {
    ...comparison,
    difficultyDistribution,
    commonQuestions: comparison.commonIds
      .map((id) => questionMap.get(id))
      .filter(Boolean),
    perSheet: comparison.perSheet.map((ps) => ({
      ...ps,
      uniqueQuestions: ps.uniqueQuestionIds
        .map((id) => questionMap.get(id))
        .filter(Boolean),
    })),
  };
}
