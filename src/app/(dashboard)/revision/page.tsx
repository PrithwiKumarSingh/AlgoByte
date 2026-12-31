import { requireUserPage } from "@/server/policies/auth-policy";
import { getFilterOptions } from "@/server/services/taxonomy-service";
import { RandomRevisionPicker } from "@/components/questions/random-revision-picker";
import { RevisionDashboard } from "@/components/questions/revision-dashboard";

export const dynamic = "force-dynamic";

export default async function RevisionPage() {
  await requireUserPage();
  const filters = await getFilterOptions();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Spaced Repetition & Revision
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Follow deterministic spaced-repetition intervals (1, 3, 7, 15, 30 days), run focused revision sessions, or pick a random solved question by pattern.
        </p>
      </div>

      <RevisionDashboard
        sheets={filters.sheets}
        patterns={filters.patterns}
        topics={filters.topics}
      />

      <RandomRevisionPicker patterns={filters.patterns} />
    </div>
  );
}
