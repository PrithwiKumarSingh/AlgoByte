import { describe, expect, it } from "vitest";
import { calculatePlanFeasibility } from "@/server/services/planner-service";
import { scoreQuestionCandidate } from "@/server/services/recommendations-service";

describe("Phase 2: Planning feasibility & rule-based recommendations", () => {
  it("deduplicates canonical questions across sheets and detects unrealistic deadlines", () => {
    const res = calculatePlanFeasibility({
      uniqueQuestionIds: ["q1", "q1", "q2", "q3", "q4", "q5", "q6"],
      solvedQuestionIds: new Set(["q1"]),
      startDate: new Date("2027-01-01T00:00:00Z"),
      targetDate: new Date("2027-01-02T00:00:00Z"),
      restDays: [],
      dailyNewTarget: 1,
    });

    expect(res.remainingUniqueQuestions).toBe(5);
    expect(res.availableStudyDays).toBe(2);
    expect(res.requiredDailyRate).toBe(2.5);
    expect(res.isUnrealistic).toBe(true);
    expect(res.warningMessage).toContain("Consider extending your target date");
  });

  it("scores rule-based recommendations deterministically with explicit reasons", () => {
    const item = scoreQuestionCandidate({
      questionId: "q2",
      title: "Minimum Window Substring",
      slug: "minimum-window-substring",
      difficulty: "HARD",
      patterns: ["Sliding Window"],
      isSolved: false,
      isOverdueRevision: true,
      confidenceLevel: 2,
      weakPatterns: new Set(["Sliding Window"]),
      inSelectedPlan: true,
    });

    expect(item).not.toBeNull();
    expect(item!.score).toBe(110); // 50 overdue + 35 low confidence + 25 in plan
    expect(item!.reasons).toContain("This question is due for revision.");
  });
});
