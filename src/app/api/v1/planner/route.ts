import { NextRequest } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import {
  generateDailyPlanTasks,
  getPlannerDashboard,
  rescheduleMissedTasksToToday,
  upsertPreparationPlan,
} from "@/server/services/planner-service";
import { PlanUpsertSchema } from "@/lib/validations/planning";
import { handleApiError, ok } from "@/lib/utils/api-response";

export async function GET() {
  try {
    const user = await requireUserApi();
    const data = await getPlannerDashboard(user.id);
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = PlanUpsertSchema.parse(await req.json());
    const plan = await upsertPreparationPlan(user.id, body);
    return ok({ plan }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const action = req.nextUrl.searchParams.get("action");
    if (action === "reschedule-missed") {
      const result = await rescheduleMissedTasksToToday(user.id);
      return ok(result);
    }
    const createdTasks = await generateDailyPlanTasks(user.id);
    return ok({ createdTasks });
  } catch (error) {
    return handleApiError(error);
  }
}
