import Link from "next/link";
import { FileCode2 } from "lucide-react";
import { requireUserPage } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { DIFFICULTY_META, PROGRAMMING_LANGUAGES } from "@/lib/constants/dsa";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function MySolutionsPage() {
  const user = await requireUserPage();
  const solutions = await prisma.solution.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      question: {
        select: { title: true, slug: true, difficulty: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          My Solutions
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Private code solutions stored across your DSA preparation workspace.
        </p>
      </div>

      {solutions.length === 0 ? (
        <EmptyState
          icon={<FileCode2 className="h-5 w-5" />}
          title="No saved solutions yet"
          description="Open any question in the Question Explorer to save your first code approach."
          action={
            <Link
              href="/questions"
              className="inline-flex h-9 items-center rounded-md bg-[var(--accent-primary)] px-4 text-sm font-medium text-white"
            >
              Explore Questions
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {solutions.map((sol) => (
            <Link
              key={sol.id}
              href={`/questions/${sol.question.slug}`}
              className="group block"
            >
              <Card className="p-5 space-y-3 transition-colors group-hover:border-[var(--border-strong)]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
                      {sol.question.title}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">{sol.title}</p>
                  </div>
                  <Badge className={DIFFICULTY_META[sol.question.difficulty].badgeClass}>
                    {DIFFICULTY_META[sol.question.difficulty].label}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                  <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-primary)]">
                    {PROGRAMMING_LANGUAGES[sol.language].label}
                  </Badge>
                  {sol.timeComplexity && (
                    <span className="font-mono">Time: {sol.timeComplexity}</span>
                  )}
                  {sol.spaceComplexity && (
                    <span className="font-mono">Space: {sol.spaceComplexity}</span>
                  )}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
