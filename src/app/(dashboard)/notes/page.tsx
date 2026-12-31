import { requireUserPage } from "@/server/policies/auth-policy";
import { NotesLibraryClient } from "@/components/knowledge/notes-library-client";

export const dynamic = "force-dynamic";

export default async function NotesLibraryPage() {
  await requireUserPage();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          My Notes Library
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Search across all question notes and standalone personal study notes.
        </p>
      </div>
      <NotesLibraryClient />
    </div>
  );
}
