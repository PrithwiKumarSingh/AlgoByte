import { requireUserPage } from "@/server/policies/auth-policy";
import { getFilterOptions } from "@/server/services/taxonomy-service";
import { QuestionExplorer } from "@/components/questions/question-explorer";
import { RandomRevisionPicker } from "@/components/questions/random-revision-picker";

export const dynamic = "force-dynamic";

export default async function RevisionPage() {
  await requireUserPage();
  const filters = await getFilterOptions();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Revision & Random Practice
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Pick a random solved question by pattern to practice again, or work through your Needs Revision queue.
        </p>
      </div>

      <RandomRevisionPicker patterns={filters.patterns} />

      <QuestionExplorer
        initialFilters={{ status: "NEEDS_REVISION" }}
        sheets={filters.sheets}
        patterns={filters.patterns}
        topics={filters.topics}
        companies={filters.companies}
      />
    </div>
  );
}
