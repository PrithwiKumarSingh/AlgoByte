import { requireUserPage } from "@/server/policies/auth-policy";
import { getFilterOptions } from "@/server/services/taxonomy-service";
import { QuestionExplorer } from "@/components/questions/question-explorer";

export const dynamic = "force-dynamic";

export default async function PatternsPage({
  searchParams,
}: {
  searchParams: Promise<{ pattern?: string }>;
}) {
  await requireUserPage();
  const [filters, sp] = await Promise.all([getFilterOptions(), searchParams]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Pattern-Based Preparation
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Master recurring algorithmic patterns such as Two Pointers, Sliding Window, Binary Search, and DP.
        </p>
      </div>
      <QuestionExplorer
        initialFilters={{ patternSlug: sp.pattern }}
        sheets={filters.sheets}
        patterns={filters.patterns}
        topics={filters.topics}
        companies={filters.companies}
      />
    </div>
  );
}
