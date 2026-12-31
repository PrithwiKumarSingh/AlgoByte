"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookMarked, Bookmark, CheckCircle2, Search } from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";

interface HandbookEntry {
  id: string;
  title: string;
  slug: string;
  introduction: string;
  whatItSolves: string;
  whenToUse: string;
  whenNotToUse: string;
  recognitionSignals: string;
  stepByStep: string;
  pseudocode: string;
  complexityNotes: string;
  commonMistakes: string;
  edgeCases: string;
  prerequisites: string[];
  userProgress: {
    isStudied: boolean;
    isBookmarked: boolean;
    privateNotes: string | null;
  } | null;
}

export function HandbookClient() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [privateNote, setPrivateNote] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["handbook", search],
    queryFn: async () => {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`/api/v1/handbook${qs}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error("Failed");
      return json.data.entries as HandbookEntry[];
    },
  });

  const entries = data ?? [];
  const active = entries.find((e) => e.id === selectedId) ?? entries[0] ?? null;

  async function updateProgress(
    handbookId: string,
    patch: { isStudied?: boolean; isBookmarked?: boolean; privateNotes?: string }
  ) {
    await fetch("/api/v1/handbook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handbookId, ...patch }),
    });
    queryClient.invalidateQueries({ queryKey: ["handbook"] });
  }

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search pattern handbook..."
          className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] pl-9 pr-3 text-xs"
        />
      </div>

      {isLoading ? (
        <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
          Loading handbook...
        </Card>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={<BookMarked className="h-5 w-5" />}
          title="No published pattern guides yet"
          description="Administrators can publish structured Pattern Handbook guides from the Admin Console."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-2">
            {entries.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => {
                  setSelectedId(e.id);
                  setPrivateNote(e.userProgress?.privateNotes ?? "");
                }}
                className={`w-full rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                  active?.id === e.id
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {e.title}
                  </span>
                  {e.userProgress?.isStudied && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  )}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                  {e.whatItSolves}
                </p>
              </button>
            ))}
          </div>

          {active && (
            <Card className="p-6 space-y-5 lg:col-span-2">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                    {active.title}
                  </h2>
                  {active.prerequisites.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {active.prerequisites.map((pre) => (
                        <Badge
                          key={pre}
                          className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
                        >
                          Prereq: {pre}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={active.userProgress?.isStudied ? "secondary" : "outline"}
                    onClick={() =>
                      updateProgress(active.id, {
                        isStudied: !active.userProgress?.isStudied,
                      })
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    {active.userProgress?.isStudied ? "Studied" : "Mark Studied"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateProgress(active.id, {
                        isBookmarked: !active.userProgress?.isBookmarked,
                      })
                    }
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        active.userProgress?.isBookmarked ? "text-amber-500" : ""
                      }`}
                      fill={active.userProgress?.isBookmarked ? "currentColor" : "none"}
                    />
                  </Button>
                </div>
              </div>

              <div className="space-y-4 text-xs leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">Introduction</h3>
                  <p className="mt-1 text-[var(--text-secondary)]">{active.introduction}</p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-md bg-[var(--bg-secondary)] p-3">
                    <h3 className="font-semibold text-[var(--text-primary)]">When to Use</h3>
                    <p className="mt-1 text-[var(--text-secondary)]">{active.whenToUse}</p>
                  </div>
                  <div className="rounded-md bg-[var(--bg-secondary)] p-3">
                    <h3 className="font-semibold text-[var(--text-primary)]">When Not to Use</h3>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {active.whenNotToUse || "—"}
                    </p>
                  </div>
                </div>
                {active.pseudocode && (
                  <div>
                    <h3 className="font-semibold text-[var(--text-primary)]">Pseudocode</h3>
                    <pre className="mt-1.5 overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 font-mono text-xs">
                      {active.pseudocode}
                    </pre>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <h3 className="font-semibold text-[var(--text-primary)]">Common Mistakes</h3>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {active.commonMistakes || "—"}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-[var(--text-primary)]">Edge Cases</h3>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {active.edgeCases || "—"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
                <label className="block text-xs font-semibold text-[var(--text-primary)]">
                  Private Learning Notes
                </label>
                <textarea
                  rows={2}
                  value={privateNote || active.userProgress?.privateNotes || ""}
                  onChange={(e) => setPrivateNote(e.target.value)}
                  placeholder="Add your personal notes for this pattern..."
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    updateProgress(active.id, { privateNotes: privateNote })
                  }
                >
                  Save Note
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
