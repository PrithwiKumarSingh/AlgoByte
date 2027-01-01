import { notFound } from "next/navigation";
import { Award, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/prisma/client";
import { COMPLETED_STATUSES } from "@/server/services/sheet-progress-service";
import { Badge, Card } from "@/components/ui/primitives";
import { MarketingNavbar } from "@/components/marketing/marketing-navbar";

export const dynamic = "force-dynamic";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;

  const user = await prisma.user.findUnique({
    where: { publicHandle: handle },
    select: {
      id: true,
      name: true,
      publicHandle: true,
      publicBio: true,
      isPublicProfile: true,
      achievements: {
        include: { achievement: true },
        orderBy: { unlockedAt: "desc" },
      },
      solutions: {
        where: { isPublic: true },
        include: { question: { select: { title: true } } },
        take: 10,
      },
    },
  });

  // Never expose private profiles, emails, private notes, or error book entries
  if (!user || !user.isPublicProfile) {
    notFound();
  }

  const solvedCount = await prisma.userProgress.count({
    where: {
      userId: user.id,
      status: { in: Array.from(COMPLETED_STATUSES) },
    },
  });

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <MarketingNavbar />
      <main className="mx-auto max-w-4xl px-4 py-10 space-y-6">
        <Card className="p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
                {user.name || "Developer"}
              </h1>
              <p className="font-mono text-xs text-[var(--text-muted)]">
                @{user.publicHandle}
              </p>
            </div>
            <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
              {solvedCount} Questions Solved
            </Badge>
          </div>
          {user.publicBio && (
            <p className="text-sm text-[var(--text-secondary)]">{user.publicBio}</p>
          )}
        </Card>

        {user.achievements.length > 0 && (
          <Card className="p-5 space-y-3">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <Award className="h-4 w-4 text-amber-500" />
              Achievements
            </h2>
            <div className="flex flex-wrap gap-2">
              {user.achievements.map((ua) => (
                <Badge
                  key={ua.id}
                  className="bg-amber-500/15 text-amber-700 dark:text-amber-300"
                >
                  {ua.achievement.title}
                </Badge>
              ))}
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}
