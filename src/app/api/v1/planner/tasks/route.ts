import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { createCustomTask } from "@/server/services/planner-service";
import { TaskCreateSchema } from "@/lib/validations/planning";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = TaskCreateSchema.parse(await req.json());
    const task = await createCustomTask(user.id, body);
    return ok({ task }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
