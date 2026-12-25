import { notFound } from "next/navigation";
import { requireUserPage } from "@/server/policies/auth-policy";
import { getPublishedSheetsWithProgress } from "@/server/services/sheet-progress-service";
import { getFilterOptions } from "@/server/services/taxonomy-service";
import { QuestionExplorer } from "@/components/questions/question-explorer";
import { Card } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function SheetDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await requireUserPage();
  const { slug } = await params;

  const [sheetsWithProgress, filters] = await Promise.all([
    getPublishedSheetsWithProgress(user.id),
    getFilterOptions(),
  ]);

  const sheet = sheetsWithProgress.find((s) => s.slug === slug);
  if (!sheet) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              {sheet.name}
            </h1>
            {sheet.description && (
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {sheet.description}
              </p>
            )}
          </div>
          <div className="shrink-0 text-right">
            <p className="font-mono text-xl font-semibold text-[var(--text-primary)]">
              {sheet.completionPercentage}%
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {sheet.solvedQuestions} / {sheet.totalQuestions} solved
            </p>
          </div>
        </div>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
            style={{ width: `${sheet.completionPercentage}%` }}
          />
        </div>
      </Card>

      <QuestionExplorer
        lockedSheetSlug={sheet.slug}
        sheets={filters.sheets}
        patterns={filters.patterns}
        topics={filters.topics}
        companies={filters.companies}
      />
    </div>
  );
}
