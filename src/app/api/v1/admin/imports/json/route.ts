import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/server/policies/auth-policy";
import { validateImportPayloadWithRowErrors } from "@/lib/validations/import";
import {
  commitSheetImport,
  detectQuestionDuplicates,
} from "@/server/services/import-service";
import { recordAuditLog } from "@/server/services/audit-service";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const JsonImportRequestSchema = z.object({
  action: z.enum(["validate", "preview", "import"]),
  publishSheet: z.boolean().optional().default(false),
  payload: z.unknown(),
});

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const body = JsonImportRequestSchema.parse(await req.json());

    const validation = validateImportPayloadWithRowErrors(body.payload);
    if (!validation.success || !validation.data) {
      return ok({
        valid: false,
        errors: validation.errors,
      });
    }

    if (body.action === "validate") {
      return ok({
        valid: true,
        errors: [],
        questionCount: validation.data.questions.length,
      });
    }

    const duplicates = await detectQuestionDuplicates(validation.data.questions);

    if (body.action === "preview") {
      return ok({
        valid: true,
        errors: [],
        sheet: validation.data.sheet,
        questions: validation.data.questions.map((q, idx) => ({
          ...q,
          position: q.position ?? idx + 1,
          duplicate: duplicates[idx],
        })),
      });
    }

    // action === "import"
    const report = await commitSheetImport({
      actorId: admin.id,
      payload: validation.data,
      publishSheet: body.publishSheet,
      sourceType: "MANUAL_JSON",
    });

    await recordAuditLog({
      actorId: admin.id,
      action: "MANUAL_JSON_IMPORT",
      targetType: "Sheet",
      targetId: report.sheetId,
      details: { ...report },
    });

    return ok({ valid: true, report }, 201);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return handleApiError(new AppError("Malformed JSON payload", 400, "INVALID_JSON"));
    }
    return handleApiError(error);
  }
}
