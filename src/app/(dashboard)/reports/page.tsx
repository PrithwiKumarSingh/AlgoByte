import { requireUserPage } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { Card } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const user = await requireUserPage();
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86_400_000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86_400_000);

  const [weeklySolved, monthlySolved, weeklyRevs, monthlyRevs, weeklyAttempts, monthlyAttempts] =
    await Promise.all([
      prisma.userProgress.count({
        where: { userId: user.id, solvedAt: { gte: sevenDaysAgo } },
      }),
      prisma.userProgress.count({
        where: { userId: user.id, solvedAt: { gte: thirtyDaysAgo } },
      }),
      prisma.revisionEvent.count({
        where: { userId: user.id, createdAt: { gte: sevenDaysAgo } },
      }),
      prisma.revisionEvent.count({
        where: { userId: user.id, createdAt: { gte: thirtyDaysAgo } },
      }),
      prisma.questionAttempt.aggregate({
        where: { userId: user.id, createdAt: { gte: sevenDaysAgo } },
        _sum: { durationSeconds: true },
      }),
      prisma.questionAttempt.aggregate({
        where: { userId: user.id, createdAt: { gte: thirtyDaysAgo } },
        _sum: { durationSeconds: true },
      }),
    ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Weekly & Monthly Preparation Reports
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Deterministic summary reports aggregated from your database activity.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold">Last 7 Days (Weekly)</h2>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Questions Solved</dt>
              <dd className="font-mono font-semibold">{weeklySolved}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Revisions Completed</dt>
              <dd className="font-mono font-semibold">{weeklyRevs}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Recorded Practice Time</dt>
              <dd className="font-mono font-semibold">
                {Math.round((weeklyAttempts._sum.durationSeconds ?? 0) / 60)} min
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold">Last 30 Days (Monthly)</h2>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Questions Solved</dt>
              <dd className="font-mono font-semibold">{monthlySolved}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Revisions Completed</dt>
              <dd className="font-mono font-semibold">{monthlyRevs}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Recorded Practice Time</dt>
              <dd className="font-mono font-semibold">
                {Math.round((monthlyAttempts._sum.durationSeconds ?? 0) / 60)} min
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
