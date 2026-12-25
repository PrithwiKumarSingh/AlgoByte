import { requireUserApi } from "@/server/policies/auth-policy";
import { getPublishedSheetsWithProgress } from "@/server/services/sheet-progress-service";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET() {
  try {
    const user = await requireUserApi();
    const sheets = await getPublishedSheetsWithProgress(user.id);
    return ok({ sheets });
  } catch (error) {
    return handleApiError(error);
  }
}
