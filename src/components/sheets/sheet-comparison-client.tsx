"use client";

import React, { useState } from "react";
import Link from "next/link";
import { GitMerge, Plus } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { DIFFICULTY_META } from "@/lib/constants/dsa";
import type { Difficulty } from "@prisma/client";

interface SheetOption {
  id: string;
  name: string;
  slug: string;
}

interface CompareQuestion {
  id: string;
  title: string;
  slug: string;
  difficulty: Difficulty;
}

interface CompareResult {
  combinedDistinctCount: number;
  commonCount: number;
  overlapPercentage: number;
  commonQuestions: CompareQuestion[];
  perSheet: Array<{
    id: string;
    name: string;
    slug: string;
    totalQuestions: number;
    uniqueCount: number;
    uniqueQuestions: CompareQuestion[];
  }>;
}

export function SheetComparisonClient({ sheets }: { sheets: SheetOption[] }) {
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(
    sheets.slice(0, 2).map((s) => s.slug)
  );
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [createdMsg, setCreatedMsg] = useState<string | null>(null);

  async function runCompare() {
    if (selectedSlugs.length < 2) return;
    setLoading(true);
    setCreatedMsg(null);
    try {
      const res = await fetch(
        `/api/v1/sheets/compare?slugs=${encodeURIComponent(selectedSlugs.join(","))}`
      );
      const json = await res.json();
      if (res.ok && json.success) {
        setResult(json.data);
      }
    } finally {
      setLoading(false);
    }
  }

  async function createPersonalSheetFromCommon() {
    if (!result || result.commonQuestions.length === 0) return;
    const res = await fetch("/api/v1/sheets/custom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `Common Overlap (${selectedSlugs.length} sheets)`,
        description: "Created from Sheet Comparison common questions.",
        questionIds: result.commonQuestions.map((q) => q.id),
      }),
    });
    if (res.ok) {
      setCreatedMsg("Personal sheet created from common questions!");
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {sheets.map((s) => {
            const active = selectedSlugs.includes(s.slug);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() =>
                  setSelectedSlugs((prev) =>
                    active ? prev.filter((x) => x !== s.slug) : [...prev, s.slug]
                  )
                }
                className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {s.name}
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          disabled={loading || selectedSlugs.length < 2}
          onClick={runCompare}
        >
          <GitMerge className="h-4 w-4" />
          {loading ? "Comparing..." : `Compare Selected (${selectedSlugs.length})`}
        </Button>
      </Card>

      {result && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="p-4">
              <p className="text-xs text-[var(--text-muted)]">Combined Distinct</p>
              <p className="mt-1 text-2xl font-semibold">{result.combinedDistinctCount}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[var(--text-muted)]">Common Questions</p>
              <p className="mt-1 text-2xl font-semibold text-emerald-500">
                {result.commonCount}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[var(--text-muted)]">Overlap %</p>
              <p className="mt-1 text-2xl font-semibold text-[var(--accent-primary)]">
                {result.overlapPercentage}%
              </p>
            </Card>
          </div>

          <Card className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                Common Canonical Questions ({result.commonCount})
              </h2>
              {result.commonQuestions.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={createPersonalSheetFromCommon}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save as Personal Sheet
                </Button>
              )}
            </div>
            {createdMsg && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400">
                {createdMsg}
              </p>
            )}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {result.commonQuestions.map((q) => (
                <Link
                  key={q.id}
                  href={`/questions/${q.slug}`}
                  className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] p-2.5 text-xs hover:bg-[var(--bg-hover)]"
                >
                  <span className="font-medium">{q.title}</span>
                  <Badge className={DIFFICULTY_META[q.difficulty].badgeClass}>
                    {DIFFICULTY_META[q.difficulty].label}
                  </Badge>
                </Link>
              ))}
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {result.perSheet.map((ps) => (
              <Card key={ps.id} className="p-5 space-y-3">
                <div className="flex justify-between text-sm font-semibold">
                  <span>{ps.name}</span>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {ps.uniqueCount} unique / {ps.totalQuestions} total
                  </span>
                </div>
                <div className="max-h-60 space-y-1.5 overflow-y-auto">
                  {ps.uniqueQuestions.map((q) => (
                    <Link
                      key={q.id}
                      href={`/questions/${q.slug}`}
                      className="flex items-center justify-between rounded border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs hover:bg-[var(--bg-hover)]"
                    >
                      <span className="truncate">{q.title}</span>
                      <Badge className={DIFFICULTY_META[q.difficulty].badgeClass}>
                        {DIFFICULTY_META[q.difficulty].label}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
