import { requireUserPage } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { ErrorBookPanel } from "@/components/questions/error-book-panel";

export const dynamic = "force-dynamic";

export default async function ErrorBookPage() {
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
          Personal Error Book
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Track recurring mistakes, failing edge cases, and key takeaways privately across your DSA preparation.
        </p>
      </div>
      <ErrorBookPanel questionsForSelect={questions} />
    </div>
  );
}
