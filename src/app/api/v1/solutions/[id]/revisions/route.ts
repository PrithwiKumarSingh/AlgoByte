import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;

    const solution = await prisma.solution.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });
    if (!solution || solution.userId !== user.id) {
      throw new AppError("Solution not found", 404, "NOT_FOUND");
    }

    const revisions = await prisma.solutionRevision.findMany({
      where: { solutionId: id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return ok({ revisions });
  } catch (error) {
    return handleApiError(error);
  }
}

const RevisionActionSchema = z.object({
  action: z.enum(["RESTORE", "CHECKPOINT"]),
  revisionId: z.string().min(1).optional(),
  checkpointName: z.string().trim().min(1).max(100).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const body = RevisionActionSchema.parse(await req.json());

    const solution = await prisma.solution.findUnique({ where: { id } });
    if (!solution || solution.userId !== user.id) {
      throw new AppError("Solution not found", 404, "NOT_FOUND");
    }

    if (body.action === "CHECKPOINT") {
      const revision = await prisma.solutionRevision.create({
        data: {
          solutionId: solution.id,
          title: solution.title,
          language: solution.language,
          code: solution.code,
          timeComplexity: solution.timeComplexity,
          spaceComplexity: solution.spaceComplexity,
          explanation: solution.explanation,
          checkpointName: body.checkpointName ?? "Checkpoint",
          isCheckpoint: true,
        },
      });
      return ok({ revision }, 201);
    }

    // RESTORE: creates a new immutable current revision without destroying newer history
    if (!body.revisionId) {
      throw new AppError("revisionId is required for RESTORE", 400, "BAD_REQUEST");
    }

    const target = await prisma.solutionRevision.findUnique({
      where: { id: body.revisionId },
    });
    if (!target || target.solutionId !== solution.id) {
      throw new AppError("Revision not found", 404, "NOT_FOUND");
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.solution.update({
        where: { id: solution.id },
        data: {
          title: target.title,
          language: target.language,
          code: target.code,
          timeComplexity: target.timeComplexity,
          spaceComplexity: target.spaceComplexity,
          explanation: target.explanation,
          version: { increment: 1 },
        },
      });

      const newRevision = await tx.solutionRevision.create({
        data: {
          solutionId: solution.id,
          title: target.title,
          language: target.language,
          code: target.code,
          timeComplexity: target.timeComplexity,
          spaceComplexity: target.spaceComplexity,
          explanation: target.explanation,
          checkpointName: `Restored from ${target.createdAt.toISOString().slice(0, 16)}`,
          isCheckpoint: true,
        },
      });

      return { solution: updated, revision: newRevision };
    });

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
