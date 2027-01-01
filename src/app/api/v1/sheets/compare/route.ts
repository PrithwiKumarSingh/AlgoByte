import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { compareAccessibleSheets } from "@/server/services/sheet-comparison-service";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const rawSlugs = req.nextUrl.searchParams.get("slugs") ?? "";
    const slugs = rawSlugs
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (slugs.length < 2) {
      throw new AppError(
        "Select at least 2 sheets to compare",
        400,
        "MIN_SHEETS_REQUIRED"
      );
    }

    const data = await compareAccessibleSheets(user.id, slugs);
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}
