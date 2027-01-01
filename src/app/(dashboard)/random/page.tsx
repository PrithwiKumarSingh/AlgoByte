import { requireUserPage } from "@/server/policies/auth-policy";
import { getFilterOptions } from "@/server/services/taxonomy-service";
import { RandomGeneratorClient } from "@/components/questions/random-generator-client";

export const dynamic = "force-dynamic";

export default async function RandomQuestionPage() {
  await requireUserPage();
  const filters = await getFilterOptions();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Random Question Generator
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Pick a random question filtered by sheet, difficulty, pattern, topic, company, or status.
        </p>
      </div>
      <RandomGeneratorClient
        sheets={filters.sheets}
        patterns={filters.patterns}
        topics={filters.topics}
        companies={filters.companies}
      />
    </div>
  );
}
