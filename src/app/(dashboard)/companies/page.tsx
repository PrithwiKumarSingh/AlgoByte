import { requireUserPage } from "@/server/policies/auth-policy";
import { getFilterOptions } from "@/server/services/taxonomy-service";
import { QuestionExplorer } from "@/components/questions/question-explorer";

export const dynamic = "force-dynamic";

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ company?: string }>;
}) {
  await requireUserPage();
  const [filters, sp] = await Promise.all([getFilterOptions(), searchParams]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Company-Wise Preparation
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Browse questions tagged with companies from imported DSA sheets.
        </p>
      </div>
      <QuestionExplorer
        initialFilters={{ companySlug: sp.company }}
        sheets={filters.sheets}
        patterns={filters.patterns}
        topics={filters.topics}
        companies={filters.companies}
      />
    </div>
  );
}
