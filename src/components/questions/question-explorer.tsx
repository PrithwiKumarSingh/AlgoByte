"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Filter,
  Search,
} from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import { DIFFICULTY_META, QUESTION_STATUS_META } from "@/lib/constants/dsa";
import type { Difficulty, QuestionStatus } from "@prisma/client";

interface FilterOption {
  id: string;
  name: string;
  slug: string;
}

interface QuestionItem {
  id: string;
  title: string;
  slug: string;
  difficulty: Difficulty;
  problemUrl: string | null;
  topics: FilterOption[];
  patterns: FilterOption[];
  companies: FilterOption[];
  status: QuestionStatus;
  isBookmarked: boolean;
  solutionCount: number;
}

export function QuestionExplorer({
  lockedSheetSlug,
  initialFilters = {},
  sheets,
  patterns,
  topics,
  companies,
}: {
  lockedSheetSlug?: string;
  initialFilters?: {
    patternSlug?: string;
    companySlug?: string;
    status?: QuestionStatus;
    bookmarked?: boolean;
  };
  sheets: FilterOption[];
  patterns: FilterOption[];
  topics: FilterOption[];
  companies: FilterOption[];
}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [sheetSlug, setSheetSlug] = useState(lockedSheetSlug ?? "");
  const [difficulty, setDifficulty] = useState("");
  const [patternSlug, setPatternSlug] = useState(initialFilters.patternSlug ?? "");
  const [topicSlug, setTopicSlug] = useState("");
  const [companySlug, setCompanySlug] = useState(initialFilters.companySlug ?? "");
  const [status, setStatus] = useState<string>(initialFilters.status ?? "");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(
    initialFilters.bookmarked ?? false
  );
  const [sortBy, setSortBy] = useState<"position" | "difficulty" | "title" | "status">(
    lockedSheetSlug ? "position" : "title"
  );
  const [page, setPage] = useState(1);

  const queryParams = new URLSearchParams();
  if (search.trim()) queryParams.set("search", search.trim());
  if (sheetSlug) queryParams.set("sheetSlug", sheetSlug);
  if (difficulty) queryParams.set("difficulty", difficulty);
  if (patternSlug) queryParams.set("patternSlug", patternSlug);
  if (topicSlug) queryParams.set("topicSlug", topicSlug);
  if (companySlug) queryParams.set("companySlug", companySlug);
  if (status) queryParams.set("status", status);
  if (bookmarkedOnly) queryParams.set("bookmarked", "true");
  queryParams.set("sortBy", sortBy);
  queryParams.set("page", String(page));
  queryParams.set("pageSize", "20");

  const { data, isLoading } = useQuery({
    queryKey: ["questions", queryParams.toString()],
    queryFn: async () => {
      const res = await fetch(`/api/v1/questions?${queryParams.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to load questions");
      }
      return json.data as {
        items: QuestionItem[];
        pagination: {
          page: number;
          pageSize: number;
          total: number;
          totalPages: number;
        };
      };
    },
  });

  async function handleStatusChange(questionId: string, nextStatus: QuestionStatus) {
    await fetch("/api/v1/progress", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId, status: nextStatus }),
    });
    queryClient.invalidateQueries({ queryKey: ["questions"] });
  }

  async function handleToggleBookmark(questionId: string) {
    await fetch("/api/v1/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId }),
    });
    queryClient.invalidateQueries({ queryKey: ["questions"] });
  }

  const items = data?.items ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search question title..."
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] pl-9 pr-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          {!lockedSheetSlug && (
            <select
              value={sheetSlug}
              onChange={(e) => {
                setSheetSlug(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-sm"
            >
              <option value="">All Sheets</option>
              {sheets.map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-sm"
          >
            <option value="">All Difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>

          <select
            value={patternSlug}
            onChange={(e) => {
              setPatternSlug(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-sm"
          >
            <option value="">All Patterns</option>
            {patterns.map((p) => (
              <option key={p.id} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={topicSlug}
            onChange={(e) => {
              setTopicSlug(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-sm"
          >
            <option value="">All Topics</option>
            {topics.map((t) => (
              <option key={t.id} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            value={companySlug}
            onChange={(e) => {
              setCompanySlug(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-sm"
          >
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-sm"
          >
            <option value="">All Statuses</option>
            {Object.entries(QUESTION_STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "position" | "difficulty" | "title" | "status"
                )
              }
              className="h-9 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-sm"
            >
              {sheetSlug && <option value="position">Sort: Sheet Order</option>}
              <option value="title">Sort: Title</option>
              <option value="difficulty">Sort: Difficulty</option>
              <option value="status">Sort: Status</option>
            </select>

            <Button
              type="button"
              variant={bookmarkedOnly ? "primary" : "outline"}
              size="sm"
              onClick={() => {
                setBookmarkedOnly((v) => !v);
                setPage(1);
              }}
              title="Filter bookmarked"
              className="h-9 px-3"
            >
              <Bookmark className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Results */}
      {isLoading ? (
        <Card className="p-8 text-center text-sm text-[var(--text-muted)]">
          Loading questions...
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Filter className="h-5 w-5" />}
          title="No matching questions"
          description="Try clearing or adjusting your search, difficulty, pattern, or company filters."
        />
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Question</th>
                    <th className="px-4 py-3">Difficulty</th>
                    <th className="px-4 py-3">Patterns</th>
                    <th className="px-4 py-3">Saved</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {items.map((q) => (
                    <tr key={q.id} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-3">
                        <select
                          value={q.status}
                          onChange={(e) =>
                            handleStatusChange(q.id, e.target.value as QuestionStatus)
                          }
                          aria-label={`Status for ${q.title}`}
                          className={`rounded-md px-2 py-1 text-xs font-medium ${QUESTION_STATUS_META[q.status].colorClass}`}
                        >
                          {Object.entries(QUESTION_STATUS_META).map(([key, meta]) => (
                            <option key={key} value={key}>
                              {meta.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/questions/${q.slug}`}
                          className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline"
                        >
                          {q.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={DIFFICULTY_META[q.difficulty].badgeClass}>
                          {DIFFICULTY_META[q.difficulty].label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">
                        {q.patterns.map((p) => p.name).join(", ") || "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-[var(--text-muted)]">
                        {q.solutionCount} sol
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleBookmark(q.id)}
                            aria-label={`Bookmark ${q.title}`}
                            className={`rounded p-1.5 cursor-pointer ${
                              q.isBookmarked
                                ? "text-amber-500"
                                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            <Bookmark
                              className="h-4 w-4"
                              fill={q.isBookmarked ? "currentColor" : "none"}
                            />
                          </button>
                          {q.problemUrl && (
                            <a
                              href={q.problemUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                              title="Open external problem"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {items.map((q) => (
              <Card key={q.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/questions/${q.slug}`}
                    className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-text)]"
                  >
                    {q.title}
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(q.id)}
                    className={q.isBookmarked ? "text-amber-500" : "text-[var(--text-muted)]"}
                    aria-label="Toggle bookmark"
                  >
                    <Bookmark
                      className="h-4 w-4"
                      fill={q.isBookmarked ? "currentColor" : "none"}
                    />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={DIFFICULTY_META[q.difficulty].badgeClass}>
                    {DIFFICULTY_META[q.difficulty].label}
                  </Badge>
                  {q.patterns.slice(0, 2).map((p) => (
                    <Badge
                      key={p.id}
                      className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
                    >
                      {p.name}
                    </Badge>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <select
                    value={q.status}
                    onChange={(e) =>
                      handleStatusChange(q.id, e.target.value as QuestionStatus)
                    }
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${QUESTION_STATUS_META[q.status].colorClass}`}
                  >
                    {Object.entries(QUESTION_STATUS_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                  <Link
                    href={`/questions/${q.slug}`}
                    className="text-xs font-medium text-[var(--accent-text)]"
                  >
                    Open Workspace →
                  </Link>
                </div>
              </Card>
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-[var(--text-muted)]">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} questions)
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
