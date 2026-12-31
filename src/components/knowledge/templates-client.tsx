"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Plus, Search, Star, Trash2 } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { PROGRAMMING_LANGUAGES } from "@/lib/constants/dsa";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import type { ProgrammingLanguage } from "@prisma/client";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-64 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
      Loading editor...
    </div>
  ),
});

interface TemplateItem {
  id: string;
  title: string;
  description: string | null;
  language: ProgrammingLanguage;
  code: string;
  timeComplexity: string | null;
  spaceComplexity: string | null;
  isFavorite: boolean;
  revisions: Array<{ id: string; createdAt: string }>;
}

export function TemplatesClient() {
  const { resolvedTheme } = useTheme();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<ProgrammingLanguage>("PYTHON");
  const [code, setCode] = useState(PROGRAMMING_LANGUAGES.PYTHON.starterCode);
  const [timeComplexity, setTimeComplexity] = useState("");
  const [spaceComplexity, setSpaceComplexity] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (favOnly) params.set("favorite", "true");

  const { data, isLoading } = useQuery({
    queryKey: ["templates", params.toString()],
    queryFn: async () => {
      const res = await fetch(`/api/v1/templates?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error("Failed");
      return json.data.templates as TemplateItem[];
    },
  });

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await fetch("/api/v1/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          language,
          code,
          timeComplexity: timeComplexity.trim() || null,
          spaceComplexity: spaceComplexity.trim() || null,
          description: description.trim() || null,
        }),
      });
      setTitle("");
      setDescription("");
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ["templates"] });
    } finally {
      setBusy(false);
    }
  }

  async function handleCopy(item: TemplateItem) {
    await navigator.clipboard.writeText(item.code);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  async function toggleFavorite(item: TemplateItem) {
    await fetch(`/api/v1/templates/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFavorite: !item.isFavorite }),
    });
    queryClient.invalidateQueries({ queryKey: ["templates"] });
  }

  async function duplicateTemplate(item: TemplateItem) {
    await fetch(`/api/v1/templates/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ duplicate: true }),
    });
    queryClient.invalidateQueries({ queryKey: ["templates"] });
  }

  async function deleteTemplate(id: string) {
    await fetch(`/api/v1/templates/${id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["templates"] });
  }

  const templates = data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] pl-8 pr-3 text-xs"
            />
          </div>
          <Button
            type="button"
            size="sm"
            variant={favOnly ? "primary" : "outline"}
            onClick={() => setFavOnly((f) => !f)}
          >
            <Star className="h-3.5 w-3.5" />
            Favorites
          </Button>
        </div>

        <Button type="button" size="sm" onClick={() => setShowForm((s) => !s)}>
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "New Template"}
        </Button>
      </div>

      {showForm && (
        <Card className="p-5">
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Template title (e.g. Disjoint Set Union)"
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs sm:col-span-2"
              />
              <select
                value={language}
                onChange={(e) => {
                  const l = e.target.value as ProgrammingLanguage;
                  setLanguage(l);
                  setCode(PROGRAMMING_LANGUAGES[l].starterCode);
                }}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                {Object.entries(PROGRAMMING_LANGUAGES).map(([k, m]) => (
                  <option key={k} value={k}>
                    {m.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={timeComplexity}
                onChange={(e) => setTimeComplexity(e.target.value)}
                placeholder="Time e.g. O(α(n))"
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="When to use this template..."
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
              <input
                type="text"
                value={spaceComplexity}
                onChange={(e) => setSpaceComplexity(e.target.value)}
                placeholder="Space e.g. O(n)"
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 font-mono text-xs"
              />
            </div>

            <div className="h-64 overflow-hidden rounded-md border border-[var(--border-subtle)]">
              <MonacoEditor
                height="256px"
                language={PROGRAMMING_LANGUAGES[language].monacoId}
                theme={resolvedTheme === "dark" ? "vs-dark" : "light"}
                value={code}
                onChange={(v) => setCode(v ?? "")}
                options={{ minimap: { enabled: false }, fontSize: 13 }}
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={busy}>
                Save Template
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading ? (
        <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
          Loading templates...
        </Card>
      ) : templates.length === 0 ? (
        <EmptyState
          title="No code templates saved"
          description="Store reusable Binary Search, DSU, Dijkstra, Trie, or Segment Tree templates privately."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {templates.map((t) => (
            <Card key={t.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {t.title}
                  </h3>
                  {t.description && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      {t.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(t)}
                    className={`rounded p-1.5 cursor-pointer ${
                      t.isFavorite ? "text-amber-500" : "text-[var(--text-muted)]"
                    }`}
                    aria-label="Favorite template"
                  >
                    <Star
                      className="h-4 w-4"
                      fill={t.isFavorite ? "currentColor" : "none"}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTemplate(t.id)}
                    className="rounded p-1.5 text-red-500 hover:bg-red-500/10 cursor-pointer"
                    aria-label="Delete template"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-[11px]">
                <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-primary)]">
                  {PROGRAMMING_LANGUAGES[t.language].label}
                </Badge>
                {t.timeComplexity && (
                  <span className="font-mono text-[var(--text-muted)]">
                    Time: {t.timeComplexity}
                  </span>
                )}
                {t.spaceComplexity && (
                  <span className="font-mono text-[var(--text-muted)]">
                    Space: {t.spaceComplexity}
                  </span>
                )}
                <span className="text-[var(--text-muted)]">
                  · {t.revisions.length} rev
                </span>
              </div>

              <pre className="max-h-40 overflow-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 font-mono text-xs">
                {t.code}
              </pre>

              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleCopy(t)}
                >
                  {copiedId === t.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Code
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => duplicateTemplate(t)}
                >
                  Duplicate
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
