import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { patchGoalForUser } from "@/server/services/goals-service";
import { GoalPatchSchema } from "@/lib/validations/planning";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const body = GoalPatchSchema.parse(await req.json());
    const goal = await patchGoalForUser(user.id, id, body);
    return ok({ goal });
  } catch (error) {
    return handleApiError(error);
  }
}
