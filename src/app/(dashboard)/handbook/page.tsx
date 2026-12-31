import { requireUserPage } from "@/server/policies/auth-policy";
import { HandbookClient } from "@/components/knowledge/handbook-client";

export const dynamic = "force-dynamic";

export default async function HandbookPage() {
  await requireUserPage();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          DSA Pattern Handbook
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Understand pattern recognition signals, pseudocode, complexity, and edge cases before solving problems.
        </p>
      </div>
      <HandbookClient />
    </div>
  );
}
