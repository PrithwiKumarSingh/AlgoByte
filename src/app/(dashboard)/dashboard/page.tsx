import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Flame, RotateCcw } from "lucide-react";
import { requireUserPage } from "@/server/policies/auth-policy";
import { getPublishedSheetsWithProgress } from "@/server/services/sheet-progress-service";
import { getUserAnalytics } from "@/server/services/analytics-service";
import { Card, EmptyState } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function UserDashboardPage() {
  const user = await requireUserPage();
  const [sheets, analytics] = await Promise.all([
    getPublishedSheetsWithProgress(user.id),
    getUserAnalytics(user.id),
  ]);

  const { summary } = analytics;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Welcome back{user.name ? `, ${user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Track your DSA sheets, revisit saved solutions, and stay consistent.
          </p>
        </div>
        <Link
          href="/questions"
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-4 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
        >
          Browse Questions
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Solved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
            {summary.solvedQuestions}
            <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">
              / {summary.totalQuestions}
            </span>
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Needs Revision</span>
            <RotateCcw className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
            {summary.revisionPending}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Mastered</span>
            <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
            {summary.masteredQuestions}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Daily Streak</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
            {summary.dailyStreak}d
          </p>
        </Card>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            DSA Sheets
          </h2>
          <Link
            href="/sheets"
            className="text-xs font-medium text-[var(--accent-text)] hover:underline"
          >
            View all sheets
          </Link>
        </div>

        {sheets.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="No published DSA sheets yet"
            description="Once an administrator publishes DSA sheets, they will appear here with independent progress tracking."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {sheets.map((sheet) => (
              <Link key={sheet.id} href={`/sheets/${sheet.slug}`} className="group block">
                <Card className="flex h-full flex-col justify-between p-5 transition-colors group-hover:border-[var(--border-strong)]">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
                        {sheet.name}
                      </h3>
                      <span className="font-mono text-xs font-medium text-[var(--text-muted)]">
                        {sheet.completionPercentage}%
                      </span>
                    </div>
                    {sheet.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                        {sheet.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 space-y-2">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                        style={{ width: `${sheet.completionPercentage}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                      <span>
                        {sheet.solvedQuestions} / {sheet.totalQuestions} solved
                      </span>
                      <span>{sheet.remainingQuestions} remaining</span>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
