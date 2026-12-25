import { prisma } from "@/lib/prisma/client";
import { TaxonomyManager } from "@/components/admin/taxonomy-manager";

export const dynamic = "force-dynamic";

export default async function AdminPatternsPage() {
  const rows = await prisma.pattern.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { questions: true } } },
  });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Pattern Management
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage algorithmic patterns used to classify canonical DSA questions.
        </p>
      </div>
      <TaxonomyManager
        kind="pattern"
        title="Pattern"
        items={rows.map((r) => ({
          id: r.id,
          name: r.name,
          slug: r.slug,
          questionCount: r._count.questions,
        }))}
      />
    </div>
  );
}
