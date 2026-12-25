import { prisma } from "@/lib/prisma/client";
import type { QuestionStatus } from "@prisma/client";

export const COMPLETED_STATUSES: ReadonlySet<QuestionStatus> = new Set([
  "SOLVED",
  "NEEDS_REVISION",
  "MASTERED",
]);

export interface SheetProgressSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  thumbnailUrl: string | null;
  totalQuestions: number;
  solvedQuestions: number;
  remainingQuestions: number;
  completionPercentage: number;
  isFollowed: boolean;
}

/**
 * Pure helper for calculating completion metrics from canonical question IDs
 * and a user's status map. Tested directly in unit tests.
 */
export function calculateSheetCompletion(
  canonicalQuestionIds: string[],
  statusByQuestionId: Map<string, QuestionStatus>
): {
  totalQuestions: number;
  solvedQuestions: number;
  remainingQuestions: number;
  completionPercentage: number;
} {
  const uniqueIds = new Set(canonicalQuestionIds);
  const totalQuestions = uniqueIds.size;
  let solvedQuestions = 0;

  for (const qId of uniqueIds) {
    const status = statusByQuestionId.get(qId);
    if (status && COMPLETED_STATUSES.has(status)) {
      solvedQuestions += 1;
    }
  }

  const remainingQuestions = Math.max(0, totalQuestions - solvedQuestions);
  const completionPercentage =
    totalQuestions === 0 ? 0 : Math.round((solvedQuestions / totalQuestions) * 100);

  return {
    totalQuestions,
    solvedQuestions,
    remainingQuestions,
    completionPercentage,
  };
}

/**
 * Fetches all published sheets with independent per-sheet progress
 * computed from canonical UserProgress records (zero duplicated counts).
 */
export async function getPublishedSheetsWithProgress(
  userId: string
): Promise<SheetProgressSummary[]> {
  const [sheets, progressRows, userSheets] = await Promise.all([
    prisma.sheet.findMany({
      where: {
        isPublished: true,
        isArchived: false,
        visibility: { in: ["PUBLIC", "UNLISTED"] },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        thumbnailUrl: true,
        questions: {
          select: { questionId: true },
        },
      },
    }),
    prisma.userProgress.findMany({
      where: { userId },
      select: { questionId: true, status: true },
    }),
    prisma.userSheet.findMany({
      where: { userId },
      select: { sheetId: true },
    }),
  ]);

  const statusMap = new Map<string, QuestionStatus>(
    progressRows.map((p) => [p.questionId, p.status])
  );
  const followedSet = new Set(userSheets.map((us) => us.sheetId));

  return sheets.map((sheet) => {
    const calc = calculateSheetCompletion(
      sheet.questions.map((q) => q.questionId),
      statusMap
    );

    return {
      id: sheet.id,
      name: sheet.name,
      slug: sheet.slug,
      description: sheet.description,
      thumbnailUrl: sheet.thumbnailUrl,
      ...calc,
      isFollowed: followedSet.has(sheet.id),
    };
  });
}
