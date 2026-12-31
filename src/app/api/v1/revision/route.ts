import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import {
  completeRevisionWithFeedback,
  getRevisionDashboardData,
  scheduleOrUpdateRevision,
} from "@/server/services/revision-service";
import {
  RevisionCompleteSchema,
  RevisionScheduleActionSchema,
} from "@/lib/validations/learning";
import { handleApiError, ok } from "@/lib/utils/api-response";
import type { Difficulty } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const sp = req.nextUrl.searchParams;
    const confidenceRaw = sp.get("confidenceLevel");

    const data = await getRevisionDashboardData(user.id, {
      sheetSlug: sp.get("sheetSlug") || undefined,
      topicSlug: sp.get("topicSlug") || undefined,
      patternSlug: sp.get("patternSlug") || undefined,
      difficulty: (sp.get("difficulty") as Difficulty) || undefined,
      confidenceLevel: confidenceRaw ? Number(confidenceRaw) : undefined,
    });

    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = RevisionScheduleActionSchema.parse(await req.json());
    const schedule = await scheduleOrUpdateRevision({
      userId: user.id,
      ...body,
    });
    return ok({ schedule });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = RevisionCompleteSchema.parse(await req.json());
    const result = await completeRevisionWithFeedback({
      userId: user.id,
      ...body,
    });
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
