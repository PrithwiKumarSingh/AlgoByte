import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { COMPLETED_STATUSES } from "@/server/services/sheet-progress-service";
import { handleApiError, ok } from "@/lib/utils/api-response";

const CompanyPrepSchema = z.object({
  companyId: z.string().min(1),
  interviewDate: z.string().datetime().nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
});

export async function GET() {
  try {
    const user = await requireUserApi();
    const [prepLists, companies, progressRows] = await Promise.all([
      prisma.companyPrepList.findMany({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.company.findMany({
        include: {
          questions: { select: { questionId: true } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.userProgress.findMany({
        where: { userId: user.id },
        select: { questionId: true, status: true },
      }),
    ]);

    const solvedSet = new Set(
      progressRows
        .filter((p) => COMPLETED_STATUSES.has(p.status))
        .map((p) => p.questionId)
    );

    const companyMap = new Map(companies.map((c) => [c.id, c]));

    const items = prepLists
      .map((pl) => {
        const company = companyMap.get(pl.companyId);
        if (!company) return null;
        const total = company.questions.length;
        const solved = company.questions.filter((q) =>
          solvedSet.has(q.questionId)
        ).length;
        return {
          ...pl,
          companyName: company.name,
          companySlug: company.slug,
          totalQuestions: total,
          solvedQuestions: solved,
        };
      })
      .filter(Boolean);

    return ok({ prepLists: items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = CompanyPrepSchema.parse(await req.json());

    const prep = await prisma.companyPrepList.upsert({
      where: {
        userId_companyId: { userId: user.id, companyId: body.companyId },
      },
      update: {
        interviewDate: body.interviewDate ? new Date(body.interviewDate) : null,
        notes: body.notes ?? null,
      },
      create: {
        userId: user.id,
        companyId: body.companyId,
        interviewDate: body.interviewDate ? new Date(body.interviewDate) : null,
        notes: body.notes ?? null,
      },
    });

    return ok({ prep }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const id = req.nextUrl.searchParams.get("id");
    if (id) {
      await prisma.companyPrepList.deleteMany({
        where: { id, userId: user.id },
      });
    }
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
