import { requireUserPage } from "@/server/policies/auth-policy";
import { getFilterOptions } from "@/server/services/taxonomy-service";
import { QuestionExplorer } from "@/components/questions/question-explorer";

export const dynamic = "force-dynamic";

export default async function AllQuestionsPage() {
  await requireUserPage();
  const filters = await getFilterOptions();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Question Explorer
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Filter canonical DSA questions across sheets, patterns, topics, companies, and completion status.
        </p>
      </div>

      <QuestionExplorer
        sheets={filters.sheets}
        patterns={filters.patterns}
        topics={filters.topics}
        companies={filters.companies}
      />
    </div>
  );
}
