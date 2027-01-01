import Link from "next/link";
import { BookOpen } from "lucide-react";
import { requireUserPage } from "@/server/policies/auth-policy";
import { getPublishedSheetsWithProgress } from "@/server/services/sheet-progress-service";
import { Card, EmptyState } from "@/components/ui/primitives";
import { CustomSheetsPanel } from "@/components/sheets/custom-sheets-panel";

export const dynamic = "force-dynamic";

export default async function SheetsPage() {
  const user = await requireUserPage();
  const sheets = await getPublishedSheetsWithProgress(user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          DSA Sheets
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Track completion independently across each curated sheet. Solving a canonical question updates every sheet it belongs to.
        </p>
      </div>

      {sheets.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No sheets published"
          description="Check back once DSA sheets are published."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sheets.map((sheet) => (
            <Link key={sheet.id} href={`/sheets/${sheet.slug}`} className="group block">
              <Card className="flex h-full flex-col justify-between p-5 transition-colors group-hover:border-[var(--border-strong)]">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
                      {sheet.name}
                    </h2>
                    <span className="rounded bg-[var(--bg-tertiary)] px-2 py-0.5 font-mono text-xs text-[var(--text-primary)]">
                      {sheet.completionPercentage}%
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-[var(--text-secondary)]">
                    {sheet.description || "Structured DSA interview preparation sheet."}
                  </p>
                </div>

                <div className="mt-5 space-y-2">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                      style={{ width: `${sheet.completionPercentage}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-[var(--text-muted)]">
                    <span>
                      {sheet.solvedQuestions} / {sheet.totalQuestions} completed
                    </span>
                    <span>{sheet.remainingQuestions} left</span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <CustomSheetsPanel
        publishedSheets={sheets.map((s) => ({ id: s.id, name: s.name }))}
      />
    </div>
  );
}
