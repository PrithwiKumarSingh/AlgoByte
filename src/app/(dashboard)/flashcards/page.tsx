import { requireUserPage } from "@/server/policies/auth-policy";
import { FlashcardsClient } from "@/components/knowledge/flashcards-client";

export const dynamic = "force-dynamic";

export default async function FlashcardsPage() {
  await requireUserPage();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          DSA Flashcards
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manual active-recall decks for patterns, edge cases, and complexity analysis.
        </p>
      </div>
      <FlashcardsClient />
    </div>
  );
}
