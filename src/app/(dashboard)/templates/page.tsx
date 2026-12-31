import { requireUserPage } from "@/server/policies/auth-policy";
import { TemplatesClient } from "@/components/knowledge/templates-client";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  await requireUserPage();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Personal Code Template Library
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Maintain private, reusable algorithm implementations with version history.
        </p>
      </div>
      <TemplatesClient />
    </div>
  );
}
