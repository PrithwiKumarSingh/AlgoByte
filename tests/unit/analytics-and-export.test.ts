import { describe, expect, it } from "vitest";
import {
  calculatePatternMastery,
  computeLongestStreak,
} from "@/server/services/analytics-service";
import { escapeCsvCell } from "@/lib/utils/csv";

describe("Phase 7-8: Pattern mastery, longest streak, and CSV export safety", () => {
  it("computes longest streak accurately", () => {
    expect(
      computeLongestStreak([
        "2027-01-01T10:00:00Z",
        "2027-01-02T10:00:00Z",
        "2027-01-03T10:00:00Z",
        "2027-01-06T10:00:00Z",
        "2027-01-07T10:00:00Z",
      ])
    ).toBe(3);
  });

  it("calculates explainable pattern mastery indicator", () => {
    expect(
      calculatePatternMastery({
        completionPct: 80,
        avgConfidence: 4,
        independentRate: 75,
      })
    ).toBe(79); // 0.5*80 + 0.3*80 + 0.2*75 = 40 + 24 + 15 = 79
  });

  it("neutralizes CSV formula injection in exported cells", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell("+1+1")).toBe("'+1+1");
    expect(escapeCsvCell('Two "Sum", Easy')).toBe('"Two ""Sum"", Easy"');
  });
});
