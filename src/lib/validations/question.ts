import { z } from "zod";
import { APP_LIMITS } from "@/lib/constants/dsa";

export const DifficultyEnum = z.enum(["EASY", "MEDIUM", "HARD"]);
export const SheetVisibilityEnum = z.enum(["PUBLIC", "UNLISTED", "PRIVATE"]);
export const QuestionStatusEnum = z.enum([
  "NOT_STARTED",
  "ATTEMPTED",
  "SOLVED",
  "NEEDS_REVISION",
  "MASTERED",
]);
export const ProgrammingLanguageEnum = z.enum([
  "JAVASCRIPT",
  "TYPESCRIPT",
  "PYTHON",
  "JAVA",
  "CPP",
  "C",
  "GO",
  "RUST",
]);

export const SheetUpsertSchema = z.object({
  name: z.string().trim().min(2).max(140),
  description: z.string().trim().max(2000).nullable().optional(),
  thumbnailUrl: z.string().trim().url().nullable().optional().or(z.literal("")),
  visibility: SheetVisibilityEnum.default("PUBLIC"),
  isPublished: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
});

export const QuestionUpsertSchema = z.object({
  title: z.string().trim().min(1).max(240),
  description: z.string().trim().max(10000).nullable().optional(),
  difficulty: DifficultyEnum.default("MEDIUM"),
  problemUrl: z.string().trim().url().nullable().optional().or(z.literal("")),
  topicIds: z.array(z.string().cuid()).default([]),
  patternIds: z.array(z.string().cuid()).default([]),
  companyIds: z.array(z.string().cuid()).default([]),
});

export const TaxonomyUpsertSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).nullable().optional(),
  logoUrl: z.string().trim().url().nullable().optional().or(z.literal("")),
});

export const ProgressUpdateSchema = z.object({
  questionId: z.string().min(1),
  status: QuestionStatusEnum,
  confidenceLevel: z.number().int().min(1).max(5).nullable().optional(),
  markRevised: z.boolean().optional(),
});

export const SolutionSaveSchema = z.object({
  id: z.string().min(1).optional(),
  questionId: z.string().min(1),
  title: z.string().trim().min(1).max(120).default("Optimal Approach"),
  language: ProgrammingLanguageEnum,
  code: z
    .string()
    .max(APP_LIMITS.MAX_SOLUTION_CODE_BYTES, "Code exceeds maximum allowed size"),
  timeComplexity: z.string().trim().max(80).nullable().optional(),
  spaceComplexity: z.string().trim().max(80).nullable().optional(),
  explanation: z.string().trim().max(5000).nullable().optional(),
  isPrimary: z.boolean().optional(),
  createRevision: z.boolean().optional(),
  checkpointName: z.string().trim().max(100).optional(),
  expectedVersion: z.number().int().min(1).optional(),
});

// Validates Tiptap JSON structure safely without allowing arbitrary non-object payloads
export const TiptapDocSchema = z.object({
  type: z.literal("doc"),
  content: z.array(z.record(z.unknown())).optional().default([]),
});

export const QuestionNoteSaveSchema = z.object({
  questionId: z.string().min(1),
  content: TiptapDocSchema,
  plainText: z.string().max(100000).optional(),
});

export const QuestionFilterQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  sheetSlug: z.string().trim().optional(),
  difficulty: DifficultyEnum.optional(),
  patternSlug: z.string().trim().optional(),
  topicSlug: z.string().trim().optional(),
  companySlug: z.string().trim().optional(),
  status: QuestionStatusEnum.optional(),
  bookmarked: z.enum(["true", "false"]).optional(),
  sortBy: z.enum(["position", "difficulty", "title", "status"]).default("position"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
