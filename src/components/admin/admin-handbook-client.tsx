"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, EyeOff, Plus } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface AdminHandbookItem {
  id: string;
  title: string;
  slug: string;
  isPublished: boolean;
  isArchived: boolean;
  sortOrder: number;
}

export function AdminHandbookClient({
  entries,
}: {
  entries: AdminHandbookItem[];
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [introduction, setIntroduction] = useState("");
  const [whatItSolves, setWhatItSolves] = useState("");
  const [whenToUse, setWhenToUse] = useState("");
  const [pseudocode, setPseudocode] = useState("");
  const [commonMistakes, setCommonMistakes] = useState("");
  const [edgeCases, setEdgeCases] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [busy, setBusy] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await fetch("/api/v1/admin/handbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          introduction,
          whatItSolves,
          whenToUse,
          pseudocode,
          commonMistakes,
          edgeCases,
          isPublished,
        }),
      });
      setTitle("");
      setIntroduction("");
      setWhatItSolves("");
      setWhenToUse("");
      setPseudocode("");
      setShowForm(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function togglePublish(item: AdminHandbookItem) {
    await fetch("/api/v1/admin/handbook", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, isPublished: !item.isPublished }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" size="sm" onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "New Handbook Entry"}
        </Button>
      </div>

      {showForm && (
        <Card className="p-5">
          <form onSubmit={handleCreate} className="space-y-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Pattern title (e.g. Sliding Window)"
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            />
            <textarea
              rows={2}
              required
              value={introduction}
              onChange={(e) => setIntroduction(e.target.value)}
              placeholder="Introduction..."
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <textarea
                rows={2}
                required
                value={whatItSolves}
                onChange={(e) => setWhatItSolves(e.target.value)}
                placeholder="What problem it solves..."
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
              />
              <textarea
                rows={2}
                required
                value={whenToUse}
                onChange={(e) => setWhenToUse(e.target.value)}
                placeholder="When to use it..."
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
              />
            </div>
            <textarea
              rows={3}
              value={pseudocode}
              onChange={(e) => setPseudocode(e.target.value)}
              placeholder="Pseudocode..."
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 font-mono text-xs"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={commonMistakes}
                onChange={(e) => setCommonMistakes(e.target.value)}
                placeholder="Common mistakes..."
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
              <input
                type="text"
                value={edgeCases}
                onChange={(e) => setEdgeCases(e.target.value)}
                placeholder="Important edge cases..."
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              Publish immediately
            </label>
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={busy}>
                Save Handbook Entry
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="divide-y divide-[var(--border-subtle)]">
        {entries.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--text-muted)]">
            No handbook entries created yet.
          </div>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
            >
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[var(--text-primary)]">
                  {entry.title}
                </span>
                <Badge
                  className={
                    entry.isPublished
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      : "bg-zinc-500/15 text-zinc-600 dark:text-zinc-300"
                  }
                >
                  {entry.isPublished ? "Published" : "Draft"}
                </Badge>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => togglePublish(entry)}
              >
                {entry.isPublished ? (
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
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
