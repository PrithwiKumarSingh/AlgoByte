import { requireUserPage } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { AttemptHistoryPanel } from "@/components/questions/attempt-history-panel";

export const dynamic = "force-dynamic";

export default async function AttemptsPage() {
  await requireUserPage();
  const questions = await prisma.question.findMany({
    orderBy: { title: "asc" },
    take: 250,
    select: { id: true, title: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Attempt History
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Chronological log of your problem-solving attempts, durations, outcomes, and confidence progression.
        </p>
      </div>
      <AttemptHistoryPanel questionsForSelect={questions} />
    </div>
  );
}
