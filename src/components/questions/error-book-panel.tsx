"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import {
  MISTAKE_CATEGORY_META,
  MISTAKE_SEVERITY_META,
} from "@/lib/constants/dsa";
import type { MistakeCategory, MistakeSeverity } from "@prisma/client";

interface MistakeItem {
  id: string;
  questionId: string;
  title: string;
  category: MistakeCategory;
  customCategory: string | null;
  incorrectApproach: string;
  whatWentWrong: string;
  correctApproach: string;
  learning: string;
  codeSnippet: string | null;
  failingTestCase: string | null;
  severity: MistakeSeverity;
  isResolved: boolean;
  isBookmarked: boolean;
  occurrenceCount: number;
  updatedAt: string;
  question: {
    id: string;
    title: string;
    slug: string;
    difficulty: string;
  };
}

export function ErrorBookPanel({
  lockedQuestionId,
  questionsForSelect = [],
}: {
  lockedQuestionId?: string;
  questionsForSelect?: Array<{ id: string; title: string }>;
}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [questionId, setQuestionId] = useState(
    lockedQuestionId ?? questionsForSelect[0]?.id ?? ""
  );
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<MistakeCategory>("LOGIC_ERROR");
  const [severity, setSeverity] = useState<MistakeSeverity>("MEDIUM");
  const [incorrectApproach, setIncorrectApproach] = useState("");
  const [whatWentWrong, setWhatWentWrong] = useState("");
  const [correctApproach, setCorrectApproach] = useState("");
  const [learning, setLearning] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [failingTestCase, setFailingTestCase] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const params = new URLSearchParams();
  if (lockedQuestionId) params.set("questionId", lockedQuestionId);
  if (search.trim()) params.set("search", search.trim());
  if (categoryFilter) params.set("category", categoryFilter);
  if (statusFilter) params.set("isResolved", statusFilter);

  const { data, isLoading } = useQuery({
    queryKey: ["mistakes", params.toString()],
    queryFn: async () => {
      const res = await fetch(`/api/v1/mistakes?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || "Failed");
      return json.data as {
        mistakes: MistakeItem[];
        summary: {
          total: number;
          unresolvedCount: number;
          recurringCategories: Array<{ category: MistakeCategory; count: number }>;
        };
      };
    },
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch("/api/v1/mistakes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: lockedQuestionId ?? questionId,
          title,
          category,
          severity,
          incorrectApproach,
          whatWentWrong,
          correctApproach,
          learning,
          codeSnippet: codeSnippet.trim() || null,
          failingTestCase: failingTestCase.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to save mistake");
      }
      setTitle("");
      setIncorrectApproach("");
      setWhatWentWrong("");
      setCorrectApproach("");
      setLearning("");
      setCodeSnippet("");
      setFailingTestCase("");
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ["mistakes"] });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save mistake");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePatch(id: string, body: Record<string, unknown>) {
    await fetch(`/api/v1/mistakes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    queryClient.invalidateQueries({ queryKey: ["mistakes"] });
  }

  async function handleDelete(id: string) {
    await fetch(`/api/v1/mistakes/${id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["mistakes"] });
  }

  const mistakes = data?.mistakes ?? [];
  const summary = data?.summary;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
          <span>Total: {summary?.total ?? 0}</span>
          <span>·</span>
          <span className="text-amber-600 dark:text-amber-400">
            Unresolved: {summary?.unresolvedCount ?? 0}
          </span>
          {summary?.recurringCategories.slice(0, 3).map((rc) => (
            <Badge
              key={rc.category}
              className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
            >
              {MISTAKE_CATEGORY_META[rc.category]} ({rc.count})
            </Badge>
          ))}
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => setShowForm((v) => !v)}
        >
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "Log Mistake"}
        </Button>
      </div>

      {showForm && (
        <Card className="p-5">
          <form onSubmit={handleCreate} className="space-y-3">
            {!lockedQuestionId && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Question
                </label>
                <select
                  value={questionId}
                  onChange={(e) => setQuestionId(e.target.value)}
                  required
                  className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
                >
                  {questionsForSelect.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Mistake title (e.g. Missed empty array base case)"
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs sm:col-span-1"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MistakeCategory)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                {Object.entries(MISTAKE_CATEGORY_META).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as MistakeSeverity)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                {Object.entries(MISTAKE_SEVERITY_META).map(([k, meta]) => (
                  <option key={k} value={k}>
                    Severity: {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <textarea
                rows={2}
                required
                value={incorrectApproach}
                onChange={(e) => setIncorrectApproach(e.target.value)}
                placeholder="Incorrect approach..."
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
              />
              <textarea
                rows={2}
                required
                value={whatWentWrong}
                onChange={(e) => setWhatWentWrong(e.target.value)}
                placeholder="What went wrong..."
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
              />
              <textarea
                rows={2}
                required
                value={correctApproach}
                onChange={(e) => setCorrectApproach(e.target.value)}
                placeholder="Correct approach..."
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
              />
              <textarea
                rows={2}
                required
                value={learning}
                onChange={(e) => setLearning(e.target.value)}
                placeholder="Key takeaway / learning..."
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
              />
              <textarea
                rows={2}
                value={failingTestCase}
                onChange={(e) => setFailingTestCase(e.target.value)}
                placeholder="Optional failing test case..."
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 font-mono text-xs"
              />
              <textarea
                rows={2}
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                placeholder="Optional code snippet..."
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 font-mono text-xs"
              />
            </div>

            {formError && <p className="text-xs text-red-500">{formError}</p>}

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? "Saving..." : "Save Mistake"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Search & Filters */}
      <Card className="p-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search mistakes..."
              className="h-8 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] pl-8 pr-3 text-xs"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
          >
            <option value="">All Categories</option>
            {Object.entries(MISTAKE_CATEGORY_META).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
          >
            <option value="">All Statuses</option>
            <option value="false">Unresolved</option>
            <option value="true">Resolved</option>
          </select>
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
          Loading error book...
        </Card>
      ) : mistakes.length === 0 ? (
        <EmptyState
          icon={<AlertTriangle className="h-5 w-5" />}
          title="No mistakes logged yet"
          description="Record mistakes, failing edge cases, and key learnings so you don't repeat them in interviews."
        />
      ) : (
        <div className="space-y-3">
          {mistakes.map((m) => (
            <Card key={m.id} className="p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {m.title}
                    </h3>
                    <Badge className={MISTAKE_SEVERITY_META[m.severity].badgeClass}>
                      {MISTAKE_SEVERITY_META[m.severity].label}
                    </Badge>
                    <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">
                      {MISTAKE_CATEGORY_META[m.category]}
                    </Badge>
                    <Badge
                      className={
                        m.isResolved
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                          : "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                      }
                    >
                      {m.isResolved ? "Resolved" : "Unresolved"}
                    </Badge>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      ×{m.occurrenceCount}
                    </span>
                  </div>
                  {!lockedQuestionId && (
                    <Link
                      href={`/questions/${m.question.slug}`}
                      className="text-xs text-[var(--accent-text)] hover:underline"
                    >
                      {m.question.title}
                    </Link>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handlePatch(m.id, { recordOccurrence: true })}
                    title="Record repeated occurrence"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Repeat
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handlePatch(m.id, { isResolved: !m.isResolved })}
                  >
                    {m.isResolved ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reopen
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        Resolve
                      </>
                    )}
                  </Button>
                  <button
                    type="button"
                    onClick={() => handlePatch(m.id, { isBookmarked: !m.isBookmarked })}
                    className={`rounded p-1.5 cursor-pointer ${
                      m.isBookmarked ? "text-amber-500" : "text-[var(--text-muted)]"
                    }`}
                    aria-label="Bookmark mistake"
                  >
                    <Bookmark
                      className="h-4 w-4"
                      fill={m.isBookmarked ? "currentColor" : "none"}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(m.id)}
                    className="rounded p-1.5 text-red-500 hover:bg-red-500/10 cursor-pointer"
                    aria-label="Delete mistake"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
                <div className="rounded-md bg-[var(--bg-secondary)] p-2.5">
                  <p className="font-medium text-[var(--text-muted)]">What went wrong</p>
                  <p className="mt-1 text-[var(--text-primary)]">{m.whatWentWrong}</p>
                </div>
                <div className="rounded-md bg-[var(--bg-secondary)] p-2.5">
                  <p className="font-medium text-[var(--text-muted)]">Correct approach & learning</p>
                  <p className="mt-1 text-[var(--text-primary)]">{m.learning}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
