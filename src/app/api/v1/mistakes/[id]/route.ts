import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import {
  deleteMistakeForUser,
  patchMistakeForUser,
} from "@/server/services/error-book-service";
import { MistakePatchSchema } from "@/lib/validations/learning";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const body = MistakePatchSchema.parse(await req.json());
    const mistake = await patchMistakeForUser(user.id, id, body);
    return ok({ mistake });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const result = await deleteMistakeForUser(user.id, id);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
