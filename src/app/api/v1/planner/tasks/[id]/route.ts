import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { patchTaskForUser } from "@/server/services/planner-service";
import { TaskPatchSchema } from "@/lib/validations/planning";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const body = TaskPatchSchema.parse(await req.json());
    const task = await patchTaskForUser(user.id, id, body);
    return ok({ task });
  } catch (error) {
    return handleApiError(error);
  }
}
