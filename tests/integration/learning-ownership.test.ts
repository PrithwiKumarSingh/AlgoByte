import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/utils/api-response";

const mockFindUniqueMistake = vi.fn();
const mockDeleteMistake = vi.fn();
const mockFindUniqueEvent = vi.fn();

vi.mock("@/lib/prisma/client", () => ({
  prisma: {
    mistake: {
      findUnique: (...args: unknown[]) => mockFindUniqueMistake(...args),
      delete: (...args: unknown[]) => mockDeleteMistake(...args),
    },
    revisionEvent: {
      findUnique: (...args: unknown[]) => mockFindUniqueEvent(...args),
    },
  },
}));

describe("Phase 1 ownership and idempotency guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("prevents non-owners from deleting another user's mistake entry", async () => {
    mockFindUniqueMistake.mockResolvedValue({
      id: "m1",
      userId: "owner-user",
    });

    const { deleteMistakeForUser } = await import(
      "@/server/services/error-book-service"
    );

    await expect(
      deleteMistakeForUser("other-user", "m1")
    ).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
    } satisfies Partial<AppError>);

    expect(mockDeleteMistake).not.toHaveBeenCalled();
  });

  it("deduplicates concurrent revision completion requests by idempotencyKey", async () => {
    mockFindUniqueEvent.mockResolvedValue({
      id: "ev-1",
      feedback: "SOLVED_INDEPENDENTLY",
      nextInterval: 7,
    });

    const { completeRevisionWithFeedback } = await import(
      "@/server/services/revision-service"
    );

    const res = await completeRevisionWithFeedback({
      userId: "u1",
      questionId: "q1",
      feedback: "SOLVED_INDEPENDENTLY",
      durationSeconds: 120,
      idempotencyKey: "rev_q1_12345678",
    });

    expect(res.deduplicated).toBe(true);
    expect(res.event.id).toBe("ev-1");
  });
});
