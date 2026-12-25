import { describe, expect, it } from "vitest";
import { calculateSheetCompletion } from "@/server/services/sheet-progress-service";
import { computeDailyStreak } from "@/server/services/analytics-service";
import type { QuestionStatus } from "@prisma/client";

describe("Sheet completion and streak calculations", () => {
  it("calculates independent sheet completion from canonical questions without double counting", () => {
    const statusMap = new Map<string, QuestionStatus>([
      ["q1", "SOLVED"],
      ["q2", "MASTERED"],
      ["q3", "ATTEMPTED"],
      ["q4", "NEEDS_REVISION"],
    ]);

    // Duplicate q1 in input array should still count once
    const result = calculateSheetCompletion(
      ["q1", "q1", "q2", "q3", "q4", "q5"],
      statusMap
    );

    expect(result.totalQuestions).toBe(5);
    expect(result.solvedQuestions).toBe(3); // SOLVED, MASTERED, NEEDS_REVISION
    expect(result.remainingQuestions).toBe(2);
    expect(result.completionPercentage).toBe(60);
  });

  it("handles empty sheets safely", () => {
    const result = calculateSheetCompletion([], new Map());
    expect(result).toEqual({
      totalQuestions: 0,
      solvedQuestions: 0,
      remainingQuestions: 0,
      completionPercentage: 0,
    });
  });

  it("computes consecutive daily streaks accurately", () => {
    const today = new Date();
    const d0 = today.toISOString();
    const d1 = new Date(today.getTime() - 86400000).toISOString();
    const d2 = new Date(today.getTime() - 2 * 86400000).toISOString();
    const d4 = new Date(today.getTime() - 4 * 86400000).toISOString();

    expect(computeDailyStreak([d0, d0, d1, d2, d4])).toBe(3);
    expect(computeDailyStreak([])).toBe(0);
  });
});
