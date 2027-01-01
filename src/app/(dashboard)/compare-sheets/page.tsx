import { requireUserPage } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { SheetComparisonClient } from "@/components/sheets/sheet-comparison-client";

export const dynamic = "force-dynamic";

export default async function CompareSheetsPage() {
  const user = await requireUserPage();
  const sheets = await prisma.sheet.findMany({
    where: {
      isArchived: false,
      OR: [{ isPublished: true }, { ownerId: user.id }],
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, slug: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Compare DSA Sheets
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Compare two or more sheets by canonical question identity to find overlaps and unique problems.
        </p>
      </div>
      <SheetComparisonClient sheets={sheets} />
    </div>
  );
}
