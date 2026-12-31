import { describe, expect, it } from "vitest";
import { calculateFlashcardInterval } from "@/app/api/v1/flashcards/route";
import {
  HandbookUpsertSchema,
  PersonalTagCreateSchema,
} from "@/lib/validations/knowledge";

describe("Phase 3: Knowledge management scheduling & validations", () => {
  it("computes flashcard review intervals by rating", () => {
    expect(calculateFlashcardInterval(1, 15)).toBe(1);
    expect(calculateFlashcardInterval(2, 7)).toBe(3);
    expect(calculateFlashcardInterval(3, 1)).toBe(7);
    expect(calculateFlashcardInterval(3, 7)).toBe(15);
    expect(calculateFlashcardInterval(4, 7)).toBe(30);
  });

  it("validates handbook and personal tag schemas", () => {
    expect(
      HandbookUpsertSchema.safeParse({
        title: "Sliding Window",
        introduction: "Maintain a dynamic window over arrays or strings.",
        whatItSolves: "Contiguous subarray/substring problems in O(n).",
        whenToUse: "When window grows/shrinks monotonically.",
      }).success
    ).toBe(true);

    expect(PersonalTagCreateSchema.safeParse({ name: "Revise before interview" }).success).toBe(
      true
    );
  });
});
