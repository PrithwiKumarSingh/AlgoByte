import { requireUserPage } from "@/server/policies/auth-policy";
import { Card } from "@/components/ui/primitives";
import { ThemePreferenceCard } from "@/components/dashboard/theme-preference-card";
import { EditorPreferencesCard } from "@/components/dashboard/editor-preferences-card";

export const dynamic = "force-dynamic";

export default async function ProfileSettingsPage() {
  const user = await requireUserPage();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Profile Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage your account details and appearance preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Google Account
          </h2>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[var(--text-muted)]">Name</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {user.name || "—"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-muted)]">Email</dt>
              <dd className="font-medium text-[var(--text-primary)]">{user.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-muted)]">Role</dt>
              <dd className="font-mono text-[var(--text-primary)]">{user.role}</dd>
            </div>
          </dl>
        </Card>

        <ThemePreferenceCard />
        <EditorPreferencesCard />
      </div>
    </div>
  );
}
