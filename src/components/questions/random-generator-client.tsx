"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, ExternalLink, Shuffle } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { DIFFICULTY_META, QUESTION_STATUS_META } from "@/lib/constants/dsa";
import type { Difficulty, QuestionStatus } from "@prisma/client";

interface FilterOption {
  id: string;
  name: string;
  slug: string;
}

interface GeneratedQuestion {
  id: string;
  title: string;
  slug: string;
  difficulty: Difficulty;
  problemUrl: string | null;
  patterns: FilterOption[];
  topics: FilterOption[];
  isBookmarked: boolean;
  status: QuestionStatus;
}

export function RandomGeneratorClient({
  sheets,
  patterns,
  topics,
  companies,
}: {
  sheets: FilterOption[];
  patterns: FilterOption[];
  topics: FilterOption[];
  companies: FilterOption[];
}) {
  const [sheetSlug, setSheetSlug] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [patternSlug, setPatternSlug] = useState("");
  const [topicSlug, setTopicSlug] = useState("");
  const [companySlug, setCompanySlug] = useState("");
  const [status, setStatus] = useState("");
  const [excludeIds, setExcludeIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalMatching, setTotalMatching] = useState(0);
  const [question, setQuestion] = useState<GeneratedQuestion | null>(null);
  const [searched, setSearched] = useState(false);

  async function generate() {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (sheetSlug) p.set("sheetSlug", sheetSlug);
      if (difficulty) p.set("difficulty", difficulty);
      if (patternSlug) p.set("patternSlug", patternSlug);
      if (topicSlug) p.set("topicSlug", topicSlug);
      if (companySlug) p.set("companySlug", companySlug);
      if (status) p.set("status", status);
      if (excludeIds.length > 0) p.set("excludeIds", excludeIds.slice(-15).join(","));

      const res = await fetch(`/api/v1/questions/random?${p.toString()}`);
      const json = await res.json();
      if (res.ok && json.success) {
        setSearched(true);
        setTotalMatching(json.data.totalMatching ?? 0);
        const q = json.data.question as GeneratedQuestion | null;
        setQuestion(q);
        if (q) setExcludeIds((prev) => [...prev, q.id]);
      }
    } finally {
      setLoading(false);
    }
  }

  async function toggleBookmark() {
    if (!question) return;
    setQuestion({ ...question, isBookmarked: !question.isBookmarked });
    await fetch("/api/v1/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: question.id }),
    });
  }

  return (
    <div className="space-y-5">
      <Card className="p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select
            value={sheetSlug}
            onChange={(e) => setSheetSlug(e.target.value)}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
          >
            <option value="">All Sheets</option>
            {sheets.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
          >
            <option value="">All Difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>

          <select
            value={patternSlug}
            onChange={(e) => setPatternSlug(e.target.value)}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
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
            onChange={(e) => setTopicSlug(e.target.value)}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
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
            onChange={(e) => setCompanySlug(e.target.value)}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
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
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
          >
            <option value="">All Statuses</option>
            {Object.entries(QUESTION_STATUS_META).map(([k, m]) => (
              <option key={k} value={k}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <Button type="button" disabled={loading} onClick={generate}>
          <Shuffle className="h-4 w-4" />
          {loading ? "Selecting..." : question ? "Generate Another" : "Pick Random Question"}
        </Button>
      </Card>

      {searched && !question && (
        <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
          No questions matched your selected filters. Try broadening one or more filters.
        </Card>
      )}

      {question && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  Pool: {totalMatching} matching
                </span>
                <Badge className={DIFFICULTY_META[question.difficulty].badgeClass}>
                  {DIFFICULTY_META[question.difficulty].label}
                </Badge>
                <Badge className={QUESTION_STATUS_META[question.status].colorClass}>
                  {QUESTION_STATUS_META[question.status].label}
                </Badge>
              </div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                {question.title}
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {question.patterns.map((p) => (
                  <Badge
                    key={p.id}
                    className="bg-[var(--accent-soft)] text-[var(--accent-text)]"
                  >
                    {p.name}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={toggleBookmark}>
                <Bookmark
                  className={`h-3.5 w-3.5 ${question.isBookmarked ? "text-amber-500" : ""}`}
                  fill={question.isBookmarked ? "currentColor" : "none"}
                />
                {question.isBookmarked ? "Bookmarked" : "Bookmark"}
              </Button>
              {question.problemUrl && (
                <a
                  href={question.problemUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-3 text-xs font-medium hover:bg-[var(--bg-hover)]"
                >
                  External Link
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <Link
                href={`/questions/${question.slug}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3.5 text-xs font-medium text-white hover:bg-[var(--accent-primary-hover)]"
              >
                Open Workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
