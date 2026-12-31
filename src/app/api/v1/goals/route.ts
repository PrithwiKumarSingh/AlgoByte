import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import {
  createGoalForUser,
  listGoalsWithRealProgress,
} from "@/server/services/goals-service";
import { GoalCreateSchema } from "@/lib/validations/planning";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET() {
  try {
    const user = await requireUserApi();
    const goals = await listGoalsWithRealProgress(user.id);
    return ok({ goals });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = GoalCreateSchema.parse(await req.json());
    const goal = await createGoalForUser(user.id, body);
    return ok({ goal }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
