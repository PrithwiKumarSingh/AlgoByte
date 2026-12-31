import { z } from "zod";

export const PlanUpsertSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().trim().min(2).max(140).default("Interview Prep Plan"),
  startDate: z.string().datetime(),
  targetDate: z.string().datetime(),
  interviewDate: z.string().datetime().nullable().optional(),
  selectedSheetIds: z.array(z.string().min(1)).default([]),
  dailyStudyMinutes: z.number().int().min(15).max(720).default(90),
  dailyNewTarget: z.number().int().min(0).max(30).default(2),
  dailyRevisionTarget: z.number().int().min(0).max(30).default(2),
  preferredDays: z.array(z.number().int().min(0).max(6)).default([1, 2, 3, 4, 5]),
  restDays: z.array(z.number().int().min(0).max(6)).default([0, 6]),
  difficultyOrder: z
    .array(z.enum(["EASY", "MEDIUM", "HARD"]))
    .default(["EASY", "MEDIUM", "HARD"]),
  patternPriorities: z.array(z.string().min(1)).default([]),
  timezone: z.string().min(1).max(64).default("UTC"),
  status: z.enum(["ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"]).optional(),
});

export const TaskCreateSchema = z.object({
  planId: z.string().min(1).nullable().optional(),
  questionId: z.string().min(1).nullable().optional(),
  title: z.string().trim().min(1).max(200),
  taskType: z
    .enum(["NEW_QUESTION", "REVISION", "CUSTOM", "MOCK_INTERVIEW"])
    .default("CUSTOM"),
  scheduledDate: z.string().datetime(),
  estimatedMinutes: z.number().int().min(5).max(480).default(30),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const TaskPatchSchema = z.object({
  status: z.enum(["PENDING", "COMPLETED", "SKIPPED", "RESCHEDULED"]).optional(),
  scheduledDate: z.string().datetime().optional(),
  sortOrder: z.number().int().min(0).optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const GoalCreateSchema = z.object({
  title: z.string().trim().min(2).max(160),
  goalType: z.enum([
    "DAILY",
    "WEEKLY",
    "MONTHLY",
    "CUSTOM_DEADLINE",
    "SHEET_COMPLETION",
    "PATTERN_COMPLETION",
    "DIFFICULTY_TARGET",
  ]),
  targetCount: z.number().int().min(1).max(5000),
  targetSheetId: z.string().min(1).nullable().optional(),
  targetPatternId: z.string().min(1).nullable().optional(),
  targetDifficulty: z.enum(["EASY", "MEDIUM", "HARD"]).nullable().optional(),
  daysPerWeek: z.number().int().min(1).max(7).nullable().optional(),
  deadline: z.string().datetime().nullable().optional(),
});

export const GoalPatchSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  targetCount: z.number().int().min(1).max(5000).optional(),
  status: z.enum(["ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"]).optional(),
  deadline: z.string().datetime().nullable().optional(),
});
