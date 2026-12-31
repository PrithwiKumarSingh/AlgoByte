import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import {
  listMistakesForUser,
  upsertMistakeForUser,
} from "@/server/services/error-book-service";
import { MistakeUpsertSchema } from "@/lib/validations/learning";
import { handleApiError, ok } from "@/lib/utils/api-response";
import type { Difficulty, MistakeCategory } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const sp = req.nextUrl.searchParams;
    const isResolvedParam = sp.get("isResolved");
    const bookmarkedParam = sp.get("bookmarked");

    const data = await listMistakesForUser(user.id, {
      search: sp.get("search") || undefined,
      questionId: sp.get("questionId") || undefined,
      category: (sp.get("category") as MistakeCategory) || undefined,
      patternSlug: sp.get("patternSlug") || undefined,
      difficulty: (sp.get("difficulty") as Difficulty) || undefined,
      isResolved:
        isResolvedParam === "true"
          ? true
          : isResolvedParam === "false"
            ? false
            : undefined,
      bookmarked:
        bookmarkedParam === "true"
          ? true
          : bookmarkedParam === "false"
            ? false
            : undefined,
    });

    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = MistakeUpsertSchema.parse(await req.json());
    const mistake = await upsertMistakeForUser(user.id, body);
    return ok({ mistake }, body.id ? 200 : 201);
  } catch (error) {
    return handleApiError(error);
  }
}
