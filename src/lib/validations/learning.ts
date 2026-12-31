import { z } from "zod";

export const RevisionFeedbackEnum = z.enum([
  "FORGOT_COMPLETELY",
  "REMEMBERED_PARTIALLY",
  "SOLVED_WITH_HINTS",
  "SOLVED_INDEPENDENTLY",
  "MASTERED",
]);

export const RevisionScheduleActionSchema = z.object({
  questionId: z.string().min(1),
  action: z.enum(["SCHEDULE", "RESCHEDULE", "POSTPONE", "SKIP", "REMOVE"]),
  intervalDays: z.number().int().min(1).max(365).optional(),
  nextReviewAt: z.string().datetime().optional(),
  timezone: z.string().min(1).max(64).default("UTC"),
});

export const RevisionCompleteSchema = z.object({
  questionId: z.string().min(1),
  feedback: RevisionFeedbackEnum,
  durationSeconds: z.number().int().min(0).max(86400).default(0),
  confidenceLevel: z.number().int().min(1).max(5).nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
  timezone: z.string().min(1).max(64).default("UTC"),
  idempotencyKey: z.string().min(8).max(128).optional(),
});

export const MistakeCategoryEnum = z.enum([
  "LOGIC_ERROR",
  "EDGE_CASE",
  "TIME_LIMIT_EXCEEDED",
  "SPACE_COMPLEXITY",
  "INTEGER_OVERFLOW",
  "INCORRECT_PATTERN",
  "INCORRECT_DATA_STRUCTURE",
  "OFF_BY_ONE",
  "INCORRECT_RECURSION",
  "INCORRECT_BASE_CASE",
  "IMPLEMENTATION_ERROR",
  "MISUNDERSTOOD_PROBLEM",
  "OTHER",
]);

export const MistakeSeverityEnum = z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);

export const MistakeUpsertSchema = z.object({
  id: z.string().min(1).optional(),
  questionId: z.string().min(1),
  title: z.string().trim().min(2).max(180),
  category: MistakeCategoryEnum.default("LOGIC_ERROR"),
  customCategory: z.string().trim().max(80).nullable().optional(),
  incorrectApproach: z.string().trim().min(1).max(8000),
  whatWentWrong: z.string().trim().min(1).max(8000),
  correctApproach: z.string().trim().min(1).max(8000),
  learning: z.string().trim().min(1).max(4000),
  codeSnippet: z.string().max(32768).nullable().optional(),
  failingTestCase: z.string().max(4000).nullable().optional(),
  severity: MistakeSeverityEnum.default("MEDIUM"),
});

export const MistakePatchSchema = z.object({
  isResolved: z.boolean().optional(),
  isBookmarked: z.boolean().optional(),
  recordOccurrence: z.boolean().optional(),
  occurrenceNotes: z.string().trim().max(2000).nullable().optional(),
  revisionEventId: z.string().min(1).optional(),
});

export const AttemptOutcomeEnum = z.enum([
  "UNABLE_TO_SOLVE",
  "PARTIALLY_SOLVED",
  "SOLVED_WITH_HINTS",
  "SOLVED_AFTER_SOLUTION",
  "SOLVED_INDEPENDENTLY",
]);

export const QuestionAttemptCreateSchema = z.object({
  questionId: z.string().min(1),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().optional(),
  durationSeconds: z.number().int().min(0).max(86400),
  outcome: AttemptOutcomeEnum,
  confidenceLevel: z.number().int().min(1).max(5).nullable().optional(),
  approachUsed: z.string().trim().max(200).nullable().optional(),
  hintsUsed: z.boolean().default(false),
  viewedSolution: z.boolean().default(false),
  solutionId: z.string().min(1).nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
});
