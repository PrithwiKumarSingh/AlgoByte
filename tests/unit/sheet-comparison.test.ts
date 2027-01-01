import { describe, expect, it } from "vitest";
import { compareSheetQuestionSets } from "@/server/services/sheet-comparison-service";

describe("Phase 5: Canonical sheet comparison", () => {
  it("computes common, unique, combined distinct, and overlap percentage by canonical IDs", () => {
    const res = compareSheetQuestionSets([
      { id: "s1", name: "Sheet A", slug: "sheet-a", questionIds: ["q1", "q2", "q3"] },
      { id: "s2", name: "Sheet B", slug: "sheet-b", questionIds: ["q2", "q3", "q4"] },
    ]);

    expect(res.combinedDistinctCount).toBe(4);
    expect(res.commonCount).toBe(2);
    expect(res.overlapPercentage).toBe(50);
    expect(res.perSheet[0]?.uniqueQuestionIds).toEqual(["q1"]);
    expect(res.perSheet[1]?.uniqueQuestionIds).toEqual(["q4"]);
  });
});
