import { notFound } from "next/navigation";
import { requireUserPage } from "@/server/policies/auth-policy";
import { getQuestionWorkspace } from "@/server/services/question-service";
import { QuestionWorkspace } from "@/components/questions/question-workspace";

export const dynamic = "force-dynamic";

export default async function QuestionWorkspacePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await requireUserPage();
  const { slug } = await params;

  const question = await getQuestionWorkspace(slug, user.id);
  if (!question) {
    notFound();
  }

  return <QuestionWorkspace question={question} />;
}
