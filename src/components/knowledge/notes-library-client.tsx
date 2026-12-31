"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, Download, Pin, Plus, Search, StickyNote } from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";

interface QuestionNoteRow {
  id: string;
  plainText: string | null;
  updatedAt: string;
  question: { id: string; title: string; slug: string; difficulty: string };
}

interface PersonalNoteRow {
  id: string;
  title: string;
  plainText: string | null;
  tags: string[];
  isPinned: boolean;
  isBookmarked: boolean;
  updatedAt: string;
}

export function NotesLibraryClient() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [tagsText, setTagsText] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["personal-notes", search],
    queryFn: async () => {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`/api/v1/personal-notes${qs}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error("Failed");
      return json.data as {
        questionNotes: QuestionNoteRow[];
        personalNotes: PersonalNoteRow[];
      };
    },
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await fetch("/api/v1/personal-notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim(),
        content: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: bodyText.trim()
                ? [{ type: "text", text: bodyText.trim() }]
                : [],
            },
          ],
        },
        plainText: bodyText.trim(),
        tags: tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      }),
    });
    setTitle("");
    setBodyText("");
    setTagsText("");
    setShowForm(false);
    queryClient.invalidateQueries({ queryKey: ["personal-notes"] });
  }

  async function patchNote(id: string, patch: { isPinned?: boolean; isArchived?: boolean }) {
    await fetch("/api/v1/personal-notes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    queryClient.invalidateQueries({ queryKey: ["personal-notes"] });
  }

  function exportMarkdown() {
    const lines: string[] = ["# AlgoByte Notes Export", ""];
    for (const n of data?.personalNotes ?? []) {
      lines.push(`## ${n.title}`, "", n.plainText ?? "", "");
    }
    for (const qn of data?.questionNotes ?? []) {
      lines.push(`## ${qn.question.title}`, "", qn.plainText ?? "", "");
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "algobyte-notes.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  const personalNotes = data?.personalNotes ?? [];
  const questionNotes = data?.questionNotes ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search question notes and personal notes..."
            className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] pl-9 pr-3 text-xs"
          />
        </div>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={exportMarkdown}>
            <Download className="h-3.5 w-3.5" />
            Export Markdown
          </Button>
          <Button type="button" size="sm" onClick={() => setShowForm((s) => !s)}>
            <Plus className="h-4 w-4" />
            New Note
          </Button>
        </div>
      </div>

      {showForm && (
        <Card className="p-5">
          <form onSubmit={handleCreate} className="space-y-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title..."
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            />
            <textarea
              rows={4}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder="Write your DSA study notes..."
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
            />
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Comma-separated tags (e.g. DP, Edge Case)"
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            />
            <div className="flex justify-end">
              <Button type="submit" size="sm">
                Save Note
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading ? (
        <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
          Loading notes library...
        </Card>
      ) : personalNotes.length === 0 && questionNotes.length === 0 ? (
        <EmptyState
          icon={<StickyNote className="h-5 w-5" />}
          title="No notes yet"
          description="Create standalone study notes or write notes inside any Question Workspace."
        />
      ) : (
        <div className="space-y-6">
          {personalNotes.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Standalone Notes ({personalNotes.length})
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {personalNotes.map((n) => (
                  <Card key={n.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {n.title}
                      </h3>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => patchNote(n.id, { isPinned: !n.isPinned })}
                          className={`rounded p-1 cursor-pointer ${
                            n.isPinned ? "text-amber-500" : "text-[var(--text-muted)]"
                          }`}
                          aria-label="Pin note"
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => patchNote(n.id, { isArchived: true })}
                          className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          aria-label="Archive note"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {n.plainText && (
                      <p className="line-clamp-3 text-xs text-[var(--text-secondary)]">
                        {n.plainText}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {n.tags.map((tag) => (
                        <Badge
                          key={tag}
                          className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {questionNotes.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Question Notes ({questionNotes.length})
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {questionNotes.map((qn) => (
                  <Link
                    key={qn.id}
                    href={`/questions/${qn.question.slug}`}
                    className="group block"
                  >
                    <Card className="p-4 space-y-1.5 group-hover:border-[var(--border-strong)]">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
                        {qn.question.title}
                      </h3>
                      <p className="line-clamp-2 text-xs text-[var(--text-secondary)]">
                        {qn.plainText || "Rich-text note"}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Updated {qn.updatedAt.slice(0, 10)}
                      </p>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
