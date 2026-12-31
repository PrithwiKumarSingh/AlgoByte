import { prisma } from "@/lib/prisma/client";
import { AdminHandbookClient } from "@/components/admin/admin-handbook-client";

export const dynamic = "force-dynamic";

export default async function AdminHandbookPage() {
  const entries = await prisma.patternHandbook.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      isPublished: true,
      isArchived: true,
      sortOrder: true,
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Pattern Handbook Management
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Author, publish, and organize structured pattern guides for learners.
        </p>
      </div>
      <AdminHandbookClient entries={entries} />
    </div>
  );
}
