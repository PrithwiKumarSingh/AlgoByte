import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const TestCaseCreateSchema = z.object({
  id: z.string().min(1).optional(),
  questionId: z.string().min(1),
  title: z.string().trim().min(1).max(160),
  input: z.string().min(1).max(8000),
  expectedOutput: z.string().min(1).max(8000),
  explanation: z.string().trim().max(4000).nullable().optional(),
  edgeCaseCategory: z.string().trim().max(80).default("EDGE_CASE"),
  mistakeId: z.string().min(1).nullable().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const questionId = req.nextUrl.searchParams.get("questionId");
    if (!questionId) throw new AppError("questionId is required", 400, "BAD_REQUEST");

    const testCases = await prisma.personalTestCase.findMany({
      where: { userId: user.id, questionId },
      orderBy: { createdAt: "desc" },
    });
    return ok({ testCases });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = TestCaseCreateSchema.parse(await req.json());

    if (body.id) {
      const existing = await prisma.personalTestCase.findUnique({
        where: { id: body.id },
      });
      if (!existing || existing.userId !== user.id) {
        throw new AppError("Test case not found", 404, "NOT_FOUND");
      }
      const testCase = await prisma.personalTestCase.update({
        where: { id: existing.id },
        data: {
          title: body.title,
          input: body.input,
          expectedOutput: body.expectedOutput,
          explanation: body.explanation ?? null,
          edgeCaseCategory: body.edgeCaseCategory,
          mistakeId: body.mistakeId ?? null,
        },
      });
      return ok({ testCase });
    }

    const testCase = await prisma.personalTestCase.create({
      data: {
        userId: user.id,
        questionId: body.questionId,
        title: body.title,
        input: body.input,
        expectedOutput: body.expectedOutput,
        explanation: body.explanation ?? null,
        edgeCaseCategory: body.edgeCaseCategory,
        mistakeId: body.mistakeId ?? null,
      },
    });
    return ok({ testCase }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
