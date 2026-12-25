import { z } from "zod";

export const ImportDifficultySchema = z.enum(["EASY", "MEDIUM", "HARD"]);

export const ImportQuestionItemSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Question title is required")
    .max(240, "Question title must be under 240 characters"),
  description: z
    .string()
    .trim()
    .max(10000, "Description is too long")
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  difficulty: ImportDifficultySchema.nullable()
    .optional()
    .transform((v) => v ?? "MEDIUM"),
  problemUrl: z
    .string()
    .trim()
    .url("Invalid problem URL")
    .refine(
      (url) => url.startsWith("https://") || url.startsWith("http://"),
      "Problem URL must use http or https"
    )
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  topics: z
    .array(z.string().trim().min(1).max(80))
    .optional()
    .default([]),
  patterns: z
    .array(z.string().trim().min(1).max(80))
    .optional()
    .default([]),
  companies: z
    .array(z.string().trim().min(1).max(80))
    .optional()
    .default([]),
  position: z.number().int().min(1).optional(),
  sectionTitle: z
    .string()
    .trim()
    .max(160)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  sourceRow: z.number().int().min(1).optional(),
});

export const ImportSheetPayloadSchema = z.object({
  sheet: z.object({
    name: z
      .string()
      .trim()
      .min(2, "Sheet name must be at least 2 characters")
      .max(140, "Sheet name must be under 140 characters"),
    description: z
      .string()
      .trim()
      .max(2000, "Sheet description must be under 2000 characters")
      .nullable()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : null)),
  }),
  questions: z
    .array(ImportQuestionItemSchema)
    .min(1, "At least one question is required")
    .max(2000, "Maximum 2000 questions per import"),
});

export type ImportQuestionItem = z.infer<typeof ImportQuestionItemSchema>;
export type ImportSheetPayload = z.infer<typeof ImportSheetPayloadSchema>;

export interface RowValidationError {
  rowIndex: number;
  sourceRow?: number;
  field: string;
  message: string;
}

export function validateImportPayloadWithRowErrors(raw: unknown): {
  success: boolean;
  data?: ImportSheetPayload;
  errors: RowValidationError[];
} {
  const parsed = ImportSheetPayloadSchema.safeParse(raw);
  if (parsed.success) {
    return { success: true, data: parsed.data, errors: [] };
  }

  const errors: RowValidationError[] = parsed.error.issues.map((issue) => {
    const path = issue.path;
    const isQuestionError = path[0] === "questions" && typeof path[1] === "number";
    const rowIndex = isQuestionError ? (path[1] as number) : -1;
    const field = isQuestionError ? path.slice(2).join(".") || "row" : path.join(".") || "root";

    return {
      rowIndex,
      field,
      message: issue.message,
    };
  });

  return { success: false, errors };
}
