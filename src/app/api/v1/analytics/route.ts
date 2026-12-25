import { requireUserApi } from "@/server/policies/auth-policy";
import { getUserAnalytics } from "@/server/services/analytics-service";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET() {
  try {
    const user = await requireUserApi();
    const analytics = await getUserAnalytics(user.id);
    return ok(analytics);
  } catch (error) {
    return handleApiError(error);
  }
}
