import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import {
  getQuestionOfTheDay,
  getRuleBasedRecommendations,
} from "@/server/services/recommendations-service";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const tz = req.nextUrl.searchParams.get("timezone") || "UTC";
    const [qotd, recommendations] = await Promise.all([
      getQuestionOfTheDay(user.id, tz),
      getRuleBasedRecommendations(user.id, 8),
    ]);
    return ok({ qotd, recommendations });
  } catch (error) {
    return handleApiError(error);
  }
}
