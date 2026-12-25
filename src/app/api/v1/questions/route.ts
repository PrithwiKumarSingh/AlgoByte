import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { listQuestionsForUser } from "@/server/services/question-service";
import { QuestionFilterQuerySchema } from "@/lib/validations/question";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const rawParams = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = QuestionFilterQuerySchema.parse(rawParams);

    const data = await listQuestionsForUser({
      userId: user.id,
      search: parsed.search,
      sheetSlug: parsed.sheetSlug,
      difficulty: parsed.difficulty,
      patternSlug: parsed.patternSlug,
      topicSlug: parsed.topicSlug,
      companySlug: parsed.companySlug,
      status: parsed.status,
      bookmarked:
        parsed.bookmarked === "true"
          ? true
          : parsed.bookmarked === "false"
            ? false
            : undefined,
      sortBy: parsed.sortBy,
      sortOrder: parsed.sortOrder,
      page: parsed.page,
      pageSize: parsed.pageSize,
    });

    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}
