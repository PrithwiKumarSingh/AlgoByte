import { describe, expect, it } from "vitest";
import {
  calculateNextRevisionInterval,
  computeNextReviewDate,
} from "@/server/services/revision-service";
import {
  MistakeUpsertSchema,
  QuestionAttemptCreateSchema,
  RevisionCompleteSchema,
} from "@/lib/validations/learning";

describe("Spaced repetition scheduling", () => {
  it("calculates deterministic intervals for each revision feedback", () => {
    expect(calculateNextRevisionInterval("FORGOT_COMPLETELY", 15)).toBe(1);
    expect(calculateNextRevisionInterval("REMEMBERED_PARTIALLY", 7)).toBe(3);
    expect(calculateNextRevisionInterval("SOLVED_WITH_HINTS", 7)).toBe(3);
    expect(calculateNextRevisionInterval("SOLVED_INDEPENDENTLY", 1)).toBe(7);
    expect(calculateNextRevisionInterval("SOLVED_INDEPENDENTLY", 7)).toBe(15);
    expect(calculateNextRevisionInterval("MASTERED", 15)).toBe(30);
  });

  it("computes timezone-aware review dates cleanly", () => {
    const base = new Date("2027-01-01T12:00:00Z");
    const next = computeNextReviewDate(base, 7, "Asia/Kolkata");
    expect(next.toISOString().slice(0, 10)).toBe("2027-01-08");

    const fallback = computeNextReviewDate(base, 3, "Invalid/Timezone");
    expect(fallback.toISOString().slice(0, 10)).toBe("2027-01-04");
  });

  it("validates revision, mistake, and attempt payloads", () => {
    expect(
      RevisionCompleteSchema.safeParse({
        questionId: "q1",
        feedback: "SOLVED_INDEPENDENTLY",
        durationSeconds: 320,
        confidenceLevel: 4,
      }).success
    ).toBe(true);

    expect(
      MistakeUpsertSchema.safeParse({
        questionId: "q1",
        title: "Off by one in binary search",
        category: "OFF_BY_ONE",
        incorrectApproach: "Used lo < hi",
        whatWentWrong: "Missed last element",
        correctApproach: "Use lo <= hi",
        learning: "Check loop invariant",
        severity: "HIGH",
      }).success
    ).toBe(true);

    expect(
      QuestionAttemptCreateSchema.safeParse({
        questionId: "q1",
        startedAt: "2027-01-01T10:00:00.000Z",
        durationSeconds: 900,
        outcome: "SOLVED_WITH_HINTS",
        confidenceLevel: 3,
        hintsUsed: true,
        viewedSolution: false,
      }).success
    ).toBe(true);
  });
});
