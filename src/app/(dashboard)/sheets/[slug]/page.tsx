import { notFound } from "next/navigation";
import { requireUserPage } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import {
  calculateSheetCompletion,
  getPublishedSheetsWithProgress,
} from "@/server/services/sheet-progress-service";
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

  let sheet = sheetsWithProgress.find((s) => s.slug === slug);
  if (!sheet) {
    const custom = await prisma.sheet.findFirst({
      where: { slug, ownerId: user.id, isArchived: false },
      include: { questions: { select: { questionId: true } } },
    });
    if (!custom) notFound();

    const progressRows = await prisma.userProgress.findMany({
      where: { userId: user.id },
      select: { questionId: true, status: true },
    });
    const statusMap = new Map(progressRows.map((p) => [p.questionId, p.status]));
    const calc = calculateSheetCompletion(
      custom.questions.map((q) => q.questionId),
      statusMap
    );
    sheet = {
      id: custom.id,
      name: custom.name,
      slug: custom.slug,
      description: custom.description,
      thumbnailUrl: custom.thumbnailUrl,
      ...calc,
      isFollowed: true,
    };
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
