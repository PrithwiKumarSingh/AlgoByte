import { requireUserPage } from "@/server/policies/auth-policy";
import { getFilterOptions } from "@/server/services/taxonomy-service";
import { MockInterviewClient } from "@/components/interviews/mock-interview-client";

export const dynamic = "force-dynamic";

export default async function MockInterviewsPage() {
  await requireUserPage();
  const filters = await getFilterOptions();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Mock Interview Mode
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Practice timed, distraction-free mock interviews with self-assessment and confidence tracking.
        </p>
      </div>
      <MockInterviewClient sheets={filters.sheets} patterns={filters.patterns} />
    </div>
  );
}
