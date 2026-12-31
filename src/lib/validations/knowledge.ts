import { z } from "zod";
import { APP_LIMITS } from "@/lib/constants/dsa";
import {
  DifficultyEnum,
  ProgrammingLanguageEnum,
  TiptapDocSchema,
} from "@/lib/validations/question";

export const HandbookUpsertSchema = z.object({
  id: z.string().min(1).optional(),
  patternId: z.string().min(1).nullable().optional(),
  title: z.string().trim().min(2).max(160),
  introduction: z.string().trim().min(1).max(10000),
  whatItSolves: z.string().trim().min(1).max(5000),
  whenToUse: z.string().trim().min(1).max(5000),
  whenNotToUse: z.string().trim().max(5000).default(""),
  recognitionSignals: z.string().trim().max(5000).default(""),
  commonProblemTypes: z.string().trim().max(5000).default(""),
  stepByStep: z.string().trim().max(10000).default(""),
  pseudocode: z.string().trim().max(10000).default(""),
  codeTemplates: z
    .array(
      z.object({
        language: z.string().min(1),
        code: z.string().max(APP_LIMITS.MAX_SOLUTION_CODE_BYTES),
      })
    )
    .default([]),
  complexityNotes: z.string().trim().max(4000).default(""),
  commonMistakes: z.string().trim().max(4000).default(""),
  edgeCases: z.string().trim().max(4000).default(""),
  prerequisites: z.array(z.string().trim()).default([]),
  relatedPatterns: z.array(z.string().trim()).default([]),
  relatedQuestionIds: z.array(z.string().trim()).default([]),
  sortOrder: z.number().int().min(0).default(0),
  isPublished: z.boolean().default(false),
});

export const HandbookProgressSchema = z.object({
  handbookId: z.string().min(1),
  isStudied: z.boolean().optional(),
  isBookmarked: z.boolean().optional(),
  privateNotes: z.string().max(10000).nullable().optional(),
});

export const CodeTemplateUpsertSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).nullable().optional(),
  language: ProgrammingLanguageEnum,
  code: z.string().max(APP_LIMITS.MAX_SOLUTION_CODE_BYTES),
  timeComplexity: z.string().trim().max(80).nullable().optional(),
  spaceComplexity: z.string().trim().max(80).nullable().optional(),
  usageExplanation: z.string().trim().max(5000).nullable().optional(),
  patternNames: z.array(z.string().trim()).default([]),
  topicNames: z.array(z.string().trim()).default([]),
  tags: z.array(z.string().trim()).default([]),
  isFavorite: z.boolean().optional(),
});

export const FlashcardDeckCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).nullable().optional(),
});

export const FlashcardCreateSchema = z.object({
  deckId: z.string().min(1),
  front: z.string().trim().min(1).max(4000),
  back: z.string().trim().min(1).max(8000),
  codeSnippet: z.string().max(16384).nullable().optional(),
  questionId: z.string().min(1).nullable().optional(),
  patternId: z.string().min(1).nullable().optional(),
  difficulty: DifficultyEnum.default("MEDIUM"),
});

export const FlashcardReviewSchema = z.object({
  flashcardId: z.string().min(1),
  rating: z.number().int().min(1).max(4),
});

export const PersonalNoteUpsertSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().trim().min(1).max(200),
  content: TiptapDocSchema,
  plainText: z.string().max(100000).optional(),
  questionId: z.string().min(1).nullable().optional(),
  patternId: z.string().min(1).nullable().optional(),
  topicId: z.string().min(1).nullable().optional(),
  tags: z.array(z.string().trim()).default([]),
});

export const PersonalTagCreateSchema = z.object({
  name: z.string().trim().min(1).max(40),
  color: z.string().trim().max(30).nullable().optional(),
});

export const PersonalTagLinkSchema = z.object({
  tagId: z.string().min(1),
  entityType: z.enum(["QUESTION", "SOLUTION", "NOTE", "MISTAKE", "TEMPLATE"]),
  entityId: z.string().min(1),
  action: z.enum(["ATTACH", "DETACH"]),
});
