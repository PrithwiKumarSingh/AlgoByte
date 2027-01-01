import { NextRequest, NextResponse } from "next/server";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { handleApiError } from "@/lib/utils/api-response";
import { escapeCsvCell } from "@/lib/utils/csv";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const format = req.nextUrl.searchParams.get("format") === "csv" ? "csv" : "json";

    const [progress, solutions, notes, mistakes, templates, attempts, revisions] =
      await Promise.all([
        prisma.userProgress.findMany({
          where: { userId: user.id },
          include: { question: { select: { title: true, difficulty: true } } },
        }),
        prisma.solution.findMany({
          where: { userId: user.id },
          select: {
            title: true,
            language: true,
            code: true,
            timeComplexity: true,
            spaceComplexity: true,
            updatedAt: true,
          },
        }),
        prisma.questionNote.findMany({
          where: { userId: user.id },
          select: { plainText: true, updatedAt: true },
        }),
        prisma.mistake.findMany({
          where: { userId: user.id },
          select: {
            title: true,
            category: true,
            severity: true,
            learning: true,
            isResolved: true,
          },
        }),
        prisma.codeTemplate.findMany({
          where: { userId: user.id },
          select: { title: true, language: true, code: true },
        }),
        prisma.questionAttempt.findMany({
          where: { userId: user.id },
          select: {
            outcome: true,
            durationSeconds: true,
            confidenceLevel: true,
            createdAt: true,
          },
        }),
        prisma.revisionEvent.findMany({
          where: { userId: user.id },
          select: {
            feedback: true,
            nextInterval: true,
            durationSeconds: true,
            createdAt: true,
          },
        }),
      ]);

    if (format === "csv") {
      const header = ["Question", "Difficulty", "Status", "Confidence", "Revisions"];
      const rows = progress.map((p) =>
        [
          escapeCsvCell(p.question.title),
          escapeCsvCell(p.question.difficulty),
          escapeCsvCell(p.status),
          escapeCsvCell(p.confidenceLevel ?? ""),
          escapeCsvCell(p.revisionCount),
        ].join(",")
      );
      const csv = [header.join(","), ...rows].join("\n");
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="algobyte-progress.csv"',
        },
      });
    }

    const payload = {
      exportedAt: new Date().toISOString(),
      progress,
      solutions,
      notes,
      mistakes,
      templates,
      attempts,
      revisions,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="algobyte-export.json"',
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
