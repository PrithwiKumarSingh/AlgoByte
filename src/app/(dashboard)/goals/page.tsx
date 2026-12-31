import { requireUserPage } from "@/server/policies/auth-policy";
import { getFilterOptions } from "@/server/services/taxonomy-service";
import { GoalsClient } from "@/components/planning/goals-client";

export const dynamic = "force-dynamic";

export default async function GoalsPage() {
  await requireUserPage();
  const filters = await getFilterOptions();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Preparation Goals
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Set measurable preparation targets backed by live database progress.
        </p>
      </div>
      <GoalsClient sheets={filters.sheets} patterns={filters.patterns} />
    </div>
  );
}
