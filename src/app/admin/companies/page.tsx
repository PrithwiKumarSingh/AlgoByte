import { prisma } from "@/lib/prisma/client";
import { TaxonomyManager } from "@/components/admin/taxonomy-manager";

export const dynamic = "force-dynamic";

export default async function AdminCompaniesPage() {
  const rows = await prisma.company.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { questions: true } } },
  });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Company Management
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage company tags associated with interview preparation questions.
        </p>
      </div>
      <TaxonomyManager
        kind="company"
        title="Company"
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
