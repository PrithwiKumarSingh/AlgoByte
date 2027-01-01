import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";
import type { Difficulty, Prisma } from "@prisma/client";

const CreateMockInterviewSchema = z.object({
  title: z.string().trim().min(2).max(160).default("Mock Technical Interview"),
  targetCompany: z.string().trim().max(80).nullable().optional(),
  questionCount: z.number().int().min(1).max(6).default(2),
  durationMinutes: z.number().int().min(15).max(180).default(60),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).nullable().optional(),
  patternSlug: z.string().trim().nullable().optional(),
  sheetSlug: z.string().trim().nullable().optional(),
});

export async function GET() {
  try {
    const user = await requireUserApi();
    const interviews = await prisma.mockInterview.findMany({
      where: { userId: user.id },
      include: {
        questions: {
          orderBy: { position: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    return ok({ interviews });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = CreateMockInterviewSchema.parse(await req.json());

    const where: Prisma.QuestionWhereInput = {};
    if (body.difficulty) where.difficulty = body.difficulty as Difficulty;
    if (body.patternSlug) {
      where.patterns = { some: { pattern: { slug: body.patternSlug } } };
    }
    if (body.sheetSlug) {
      where.sheets = { some: { sheet: { slug: body.sheetSlug } } };
    }

    const candidates = await prisma.question.findMany({
      where,
      select: { id: true },
    });

    if (candidates.length === 0) {
      throw new AppError(
        "No questions match the selected mock interview filters",
        400,
        "NO_MATCHING_QUESTIONS"
      );
    }

    // Fisher-Yates shuffle on candidate IDs
    const shuffled = [...candidates];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shuffled[i]!;
      shuffled[i] = shuffled[j]!;
      shuffled[j] = tmp;
    }

    const selected = shuffled.slice(0, body.questionCount);

    const interview = await prisma.mockInterview.create({
      data: {
        userId: user.id,
        title: body.title,
        targetCompany: body.targetCompany ?? null,
        durationMinutes: body.durationMinutes,
        status: "IN_PROGRESS",
        questions: {
          create: selected.map((q, idx) => ({
            questionId: q.id,
            position: idx + 1,
          })),
        },
      },
      include: {
        questions: { orderBy: { position: "asc" } },
      },
    });

    return ok({ interview }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
