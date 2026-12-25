import Link from "next/link";
import {
  BookOpen,
  Building2,
  FileSpreadsheet,
  FolderPlus,
  ListChecks,
  Network,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma/client";
import { Card } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    totalUsers,
    publishedSheets,
    totalQuestions,
    totalPatterns,
    totalCompanies,
    successfulImports,
    recentLogs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.sheet.count({ where: { isPublished: true, isArchived: false } }),
    prisma.question.count(),
    prisma.pattern.count(),
    prisma.company.count(),
    prisma.importJob.count({ where: { status: "COMPLETED" } }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        actor: { select: { name: true, email: true } },
      },
    }),
  ]);

  const stats = [
    { label: "Total Users", value: totalUsers, icon: <Users className="h-4 w-4" /> },
    { label: "Published Sheets", value: publishedSheets, icon: <BookOpen className="h-4 w-4" /> },
    { label: "Canonical Questions", value: totalQuestions, icon: <ListChecks className="h-4 w-4" /> },
    { label: "Patterns", value: totalPatterns, icon: <Network className="h-4 w-4" /> },
    { label: "Companies", value: totalCompanies, icon: <Building2 className="h-4 w-4" /> },
    { label: "JSON Sheet Imports", value: successfulImports, icon: <FileSpreadsheet className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Admin Overview
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Manage DSA sheets, canonical questions, taxonomy, and JSON sheet imports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/sheets/new"
            className="inline-flex h-9 items-center gap-2 rounded-md bg-[var(--accent-primary)] px-3.5 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <FolderPlus className="h-4 w-4" />
            Create Sheet (JSON)
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((item) => (
          <Card key={item.label} className="p-5">
            <div className="flex items-center justify-between text-[var(--text-muted)]">
              <span className="text-xs font-medium">{item.label}</span>
              {item.icon}
            </div>
            <p className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
              {item.value}
            </p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-[var(--border-subtle)] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Recent Administrative Activity
          </h2>
        </div>
        {recentLogs.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-[var(--text-muted)]">
            No administrative actions recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {recentLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col gap-1 px-5 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[var(--bg-tertiary)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                    {log.action}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    {log.targetType} {log.targetId ? `(${log.targetId.slice(0, 8)}…)` : ""}
                  </span>
                </div>
                <div className="text-[var(--text-muted)]">
                  {log.actor.email} · {log.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
