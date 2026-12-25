import { prisma } from "@/lib/prisma/client";
import { Badge, Card } from "@/components/ui/primitives";
import { DIFFICULTY_META } from "@/lib/constants/dsa";

export const dynamic = "force-dynamic";

export default async function AdminQuestionsPage() {
  const questions = await prisma.question.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      topics: { include: { topic: true } },
      patterns: { include: { pattern: true } },
      sheets: { include: { sheet: { select: { name: true } } } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Canonical Questions
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Deduplicated canonical questions shared across published DSA sheets.
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Difficulty</th>
                <th className="px-4 py-3">Sheets</th>
                <th className="px-4 py-3">Patterns</th>
                <th className="px-4 py-3">External ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {questions.map((q) => (
                <tr key={q.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                    {q.title}
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={DIFFICULTY_META[q.difficulty].badgeClass}>
                      {DIFFICULTY_META[q.difficulty].label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {q.sheets.map((s) => s.sheet.name).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {q.patterns.map((p) => p.pattern.name).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-[var(--text-muted)]">
                    {q.externalId ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
