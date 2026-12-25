import { prisma } from "@/lib/prisma/client";
import { AdminSheetsClient } from "@/components/admin/admin-sheets-client";

export const dynamic = "force-dynamic";

export default async function AdminSheetsPage() {
  const sheets = await prisma.sheet.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: {
      _count: { select: { questions: true, userSheets: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          DSA Sheet Management
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Publish, archive, or create structured DSA preparation sheets.
        </p>
      </div>
      <AdminSheetsClient
        sheets={sheets.map((s) => ({
          id: s.id,
          name: s.name,
          slug: s.slug,
          description: s.description,
          isPublished: s.isPublished,
          isArchived: s.isArchived,
          visibility: s.visibility,
          questionCount: s._count.questions,
          followerCount: s._count.userSheets,
        }))}
      />
    </div>
  );
}
