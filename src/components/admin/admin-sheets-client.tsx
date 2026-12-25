"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Archive, CheckCircle2, EyeOff, FolderPlus, Trash2 } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface AdminSheetRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isPublished: boolean;
  isArchived: boolean;
  visibility: string;
  questionCount: number;
  followerCount: number;
}

export function AdminSheetsClient({ sheets }: { sheets: AdminSheetRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function togglePublish(sheet: AdminSheetRow) {
    setBusyId(sheet.id);
    try {
      await fetch(`/api/v1/admin/sheets/${sheet.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !sheet.isPublished }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function toggleArchive(sheet: AdminSheetRow) {
    setBusyId(sheet.id);
    try {
      await fetch(`/api/v1/admin/sheets/${sheet.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isArchived: !sheet.isArchived }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function deleteSheet(sheet: AdminSheetRow) {
    if (!confirm(`Delete "${sheet.name}"? Canonical questions will be preserved.`)) {
      return;
    }
    setBusyId(sheet.id);
    try {
      await fetch(`/api/v1/admin/sheets/${sheet.id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link
          href="/admin/sheets/new"
          className="inline-flex h-9 items-center gap-2 rounded-md bg-[var(--accent-primary)] px-4 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
        >
          <FolderPlus className="h-4 w-4" />
          Create DSA Sheet
        </Link>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Questions</th>
                <th className="px-4 py-3">Followers</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {sheets.map((s) => (
                <tr key={s.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-3">
                    <p className="font-medium text-[var(--text-primary)]">{s.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">/{s.slug}</p>
                  </td>
                  <td className="px-4 py-3 font-mono">{s.questionCount}</td>
                  <td className="px-4 py-3 font-mono">{s.followerCount}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <Badge
                        className={
                          s.isPublished
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                            : "bg-zinc-500/15 text-zinc-600 dark:text-zinc-300"
                        }
                      >
                        {s.isPublished ? "Published" : "Draft"}
                      </Badge>
                      {s.isArchived && (
                        <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-300">
                          Archived
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === s.id}
                        onClick={() => togglePublish(s)}
                      >
                        {s.isPublished ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Unpublish
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Publish
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busyId === s.id}
                        onClick={() => toggleArchive(s)}
                        title="Archive / Unarchive"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busyId === s.id}
                        onClick={() => deleteSheet(s)}
                        title="Delete sheet"
                        className="text-red-500 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
