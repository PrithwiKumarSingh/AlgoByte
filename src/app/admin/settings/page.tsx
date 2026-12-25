import { APP_LIMITS } from "@/lib/constants/dsa";
import { Card } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Platform Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Server-enforced security limits and platform configuration.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Security & Storage Limits
          </h2>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Max Solution Code Size</dt>
              <dd className="font-mono text-[var(--text-primary)]">
                {Math.round(APP_LIMITS.MAX_SOLUTION_CODE_BYTES / 1024)} KB
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Max Questions Per JSON Import</dt>
              <dd className="font-mono text-[var(--text-primary)]">2000</dd>
            </div>
          </dl>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Platform Modes
          </h2>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Code Execution</dt>
              <dd className="font-mono text-emerald-600 dark:text-emerald-400">
                Disabled (Storage Only)
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Sheet Import Mode</dt>
              <dd className="font-mono text-[var(--text-primary)]">
                Manual JSON Array / Object
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
