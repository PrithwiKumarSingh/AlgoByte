import Link from "next/link";
import { Award } from "lucide-react";
import { requireUserPage } from "@/server/policies/auth-policy";
import { getUserAnalytics } from "@/server/services/analytics-service";
import { DIFFICULTY_META, MISTAKE_CATEGORY_META } from "@/lib/constants/dsa";
import { Badge, Card } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

function heatColor(count: number) {
  if (count === 0) return "bg-[var(--bg-tertiary)]";
  if (count === 1) return "bg-emerald-500/30";
  if (count <= 3) return "bg-emerald-500/60";
  return "bg-emerald-500";
}

export default async function AnalyticsPage() {
  const user = await requireUserPage();
  const data = await getUserAnalytics(user.id);
  const { summary } = data;
  const maxWeek = Math.max(1, ...data.weeklyActivity.map((w) => w.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Preparation Analytics
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Calculated directly from your question progress, attempts, revisions, and error book.
          </p>
        </div>
        <Link
          href="/reports"
          className="inline-flex h-9 items-center rounded-md border border-[var(--border-subtle)] px-3.5 text-xs font-medium hover:bg-[var(--bg-hover)]"
        >
          Weekly & Monthly Reports →
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Total", value: summary.totalQuestions },
          { label: "Solved", value: summary.solvedQuestions },
          { label: "Attempted", value: summary.attemptedQuestions },
          { label: "Remaining", value: summary.remainingQuestions },
          { label: "Mastered", value: summary.masteredQuestions },
          { label: "Daily Streak", value: `${summary.dailyStreak}d` },
          { label: "Longest Streak", value: `${summary.longestStreak}d` },
          { label: "Active Days", value: summary.activeDays },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-xs text-[var(--text-muted)]">{stat.label}</p>
            <p className="mt-1.5 text-xl font-semibold text-[var(--text-primary)]">
              {stat.value}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Difficulty Distribution */}
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Difficulty Distribution
          </h2>
          <div className="space-y-3">
            {data.difficultyDistribution.map((d) => {
              const pct = d.total === 0 ? 0 : Math.round((d.solved / d.total) * 100);
              return (
                <div key={d.difficulty} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)]">
                      {DIFFICULTY_META[d.difficulty].label}
                    </span>
                    <span className="font-mono text-[var(--text-muted)]">
                      {d.solved} / {d.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-primary)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Weekly Activity */}
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Weekly Activity (Last 8 Weeks)
          </h2>
          <div className="flex h-36 items-end gap-2 pt-4">
            {data.weeklyActivity.map((w) => {
              const heightPct = Math.round((w.count / maxWeek) * 100);
              return (
                <div
                  key={w.week}
                  className="flex flex-1 flex-col items-center gap-1.5"
                >
                  <div className="flex h-24 w-full items-end">
                    <div
                      className="w-full rounded-t bg-[var(--accent-primary)]/85 transition-all"
                      style={{ height: `${Math.max(6, heightPct)}%` }}
                      title={`${w.week}: ${w.count} actions`}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {w.week}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* 16-Week Heatmap */}
      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Preparation Heatmap (Last 16 Weeks)
        </h2>
        <div className="overflow-x-auto">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-fit">
            {data.heatmap.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.count} activities`}
                className={`h-3.5 w-3.5 rounded-[3px] ${heatColor(cell.count)}`}
              />
            ))}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pattern & Topic Progress */}
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Pattern-Wise Progress & Mastery Indicator
          </h2>
          <p className="text-[11px] text-[var(--text-muted)]">
            Mastery = 50% completion + 30% confidence + 20% independent solve rate (self-reported).
          </p>
          <div className="space-y-3">
            {data.patternProgress.map((p) => (
              <div key={p.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--text-primary)]">{p.name}</span>
                  <span className="font-mono text-[var(--text-muted)]">
                    {p.solved}/{p.total} · Mastery {p.masteryScore}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${p.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Performance, Revision & Error Book Metrics
          </h2>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Recorded Attempts</dt>
              <dd className="font-mono">{data.performance.totalAttempts}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Avg / Median Solving Time</dt>
              <dd className="font-mono">
                {data.performance.averageSolvingMinutes}m / {data.performance.medianSolvingMinutes}m
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Independent Solve Rate</dt>
              <dd className="font-mono">{data.performance.independentSolveRate}%</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Completed / Overdue Revisions</dt>
              <dd className="font-mono">
                {data.revisionStats.totalCompletedRevisions} / {data.revisionStats.overdueRevisions}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Unresolved Mistakes</dt>
              <dd className="font-mono">
                {data.errorBookStats.unresolvedMistakes} / {data.errorBookStats.totalMistakes}
              </dd>
            </div>
          </dl>
          {data.errorBookStats.topCategories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {data.errorBookStats.topCategories.map((c) => (
                <Badge
                  key={c.category}
                  className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
                >
                  {MISTAKE_CATEGORY_META[c.category]} ({c.count})
                </Badge>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Achievements */}
      <Card className="p-5 space-y-3">
        <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
          <Award className="h-4 w-4 text-amber-500" />
          Unlocked Achievements ({data.achievements.length})
        </h2>
        {data.achievements.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            Solve questions, maintain streaks, and complete mock interviews to unlock milestones.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {data.achievements.map((a) => (
              <Badge
                key={a.key}
                className="bg-amber-500/15 text-amber-700 dark:text-amber-300"
              >
                {a.title} — {a.description}
              </Badge>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
