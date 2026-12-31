import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import {
  listQuestionAttempts,
  recordQuestionAttempt,
} from "@/server/services/attempt-service";
import { QuestionAttemptCreateSchema } from "@/lib/validations/learning";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const questionId = req.nextUrl.searchParams.get("questionId") || undefined;
    const attempts = await listQuestionAttempts(user.id, questionId);
    return ok({ attempts });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = QuestionAttemptCreateSchema.parse(await req.json());
    const attempt = await recordQuestionAttempt(user.id, body);
    return ok({ attempt }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
