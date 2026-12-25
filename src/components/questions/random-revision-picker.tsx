"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, RotateCcw, Shuffle } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { DIFFICULTY_META, QUESTION_STATUS_META } from "@/lib/constants/dsa";
import type { Difficulty, QuestionStatus } from "@prisma/client";

interface PatternOption {
  id: string;
  name: string;
  slug: string;
}

interface RandomQuestion {
  id: string;
  title: string;
  slug: string;
  difficulty: Difficulty;
  problemUrl: string | null;
  patterns: PatternOption[];
  status: QuestionStatus;
  revisionCount: number;
  lastRevisedAt: string | null;
}

export function RandomRevisionPicker({
  patterns,
}: {
  patterns: PatternOption[];
}) {
  const [selectedPattern, setSelectedPattern] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [totalMatching, setTotalMatching] = useState(0);
  const [picked, setPicked] = useState<RandomQuestion | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pickRandomQuestion() {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (selectedPattern) params.set("patternSlug", selectedPattern);
      if (picked?.id) params.set("excludeId", picked.id);

      const res = await fetch(`/api/v1/revision/random?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to pick a random question");
      }

      setHasSearched(true);
      setTotalMatching(json.data.totalMatching ?? 0);
      setPicked(json.data.question ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to pick question");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Random Revision Picker
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Select a pattern to randomly pick 1 solved question for practice or revision.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedPattern}
            onChange={(e) => {
              setSelectedPattern(e.target.value);
              setPicked(null);
              setHasSearched(false);
            }}
            aria-label="Select pattern for random revision"
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs text-[var(--text-primary)]"
          >
            <option value="">All Solved Patterns</option>
            {patterns.map((p) => (
              <option key={p.id} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>

          <Button
            type="button"
            disabled={loading}
            onClick={pickRandomQuestion}
          >
            <Shuffle className="h-4 w-4" />
            {loading ? "Picking..." : picked ? "Pick Another" : "Pick Random Question"}
          </Button>
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-500">{error}</p>
      )}

      {hasSearched && !picked && (
        <div className="rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--bg-secondary)] px-4 py-5 text-center text-xs text-[var(--text-secondary)]">
          No solved questions found
          {selectedPattern ? " for this pattern" : ""}. Mark questions as Solved first to include them in random revision.
        </div>
      )}

      {picked && (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  Pool: {totalMatching} solved
                </span>
                <Badge className={DIFFICULTY_META[picked.difficulty].badgeClass}>
                  {DIFFICULTY_META[picked.difficulty].label}
                </Badge>
                <Badge className={QUESTION_STATUS_META[picked.status].colorClass}>
                  {QUESTION_STATUS_META[picked.status].label}
                </Badge>
              </div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {picked.title}
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <RotateCcw className="h-3 w-3" />
                  Revised {picked.revisionCount} time(s)
                </span>
                {picked.patterns.map((p) => (
                  <Badge
                    key={p.id}
                    className="bg-[var(--accent-soft)] text-[var(--accent-text)]"
                  >
                    {p.name}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {picked.problemUrl && (
                <a
                  href={picked.problemUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  Problem Link
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <Link
                href={`/questions/${picked.slug}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3.5 text-xs font-medium text-white hover:bg-[var(--accent-primary-hover)]"
              >
                Solve Again
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
