import { requireUserPage } from "@/server/policies/auth-policy";
import { PreparationCalendarClient } from "@/components/planning/preparation-calendar-client";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  await requireUserPage();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Preparation Calendar
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Inspect scheduled questions, revisions, and reschedule tasks by date.
        </p>
      </div>
      <PreparationCalendarClient />
    </div>
  );
}
