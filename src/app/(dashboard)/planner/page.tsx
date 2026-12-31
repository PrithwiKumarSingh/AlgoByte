import { requireUserPage } from "@/server/policies/auth-policy";
import { getFilterOptions } from "@/server/services/taxonomy-service";
import { DailyPlannerClient } from "@/components/planning/daily-planner-client";

export const dynamic = "force-dynamic";

export default async function PlannerPage() {
  await requireUserPage();
  const filters = await getFilterOptions();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Daily Preparation Planner
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Plan daily new questions and revisions deterministically across your selected DSA sheets.
        </p>
      </div>
      <DailyPlannerClient sheets={filters.sheets} />
    </div>
  );
}
