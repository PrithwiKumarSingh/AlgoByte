"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, History, Plus } from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import { ATTEMPT_OUTCOME_META, CONFIDENCE_LEVELS } from "@/lib/constants/dsa";
import type { AttemptOutcome } from "@prisma/client";

interface AttemptItem {
  id: string;
  questionId: string;
  startedAt: string;
  durationSeconds: number;
  outcome: AttemptOutcome;
  confidenceLevel: number | null;
  approachUsed: string | null;
  hintsUsed: boolean;
  viewedSolution: boolean;
  notes: string | null;
  createdAt: string;
  question: {
    id: string;
    title: string;
    slug: string;
    difficulty: string;
  };
}

export function AttemptHistoryPanel({
  lockedQuestionId,
  questionsForSelect = [],
}: {
  lockedQuestionId?: string;
  questionsForSelect?: Array<{ id: string; title: string }>;
}) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [questionId, setQuestionId] = useState(
    lockedQuestionId ?? questionsForSelect[0]?.id ?? ""
  );
  const [outcome, setOutcome] = useState<AttemptOutcome>("SOLVED_INDEPENDENTLY");
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [confidenceLevel, setConfidenceLevel] = useState(4);
  const [approachUsed, setApproachUsed] = useState("");
  const [hintsUsed, setHintsUsed] = useState(false);
  const [viewedSolution, setViewedSolution] = useState(false);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const queryStr = lockedQuestionId ? `?questionId=${lockedQuestionId}` : "";
  const { data, isLoading } = useQuery({
    queryKey: ["attempts", lockedQuestionId ?? "all"],
    queryFn: async () => {
      const res = await fetch(`/api/v1/attempts${queryStr}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error("Failed to load attempts");
      return json.data.attempts as AttemptItem[];
    },
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const now = new Date();
      const durationSeconds = Math.max(0, Math.round(durationMinutes * 60));
      const startedAt = new Date(now.getTime() - durationSeconds * 1000).toISOString();

      await fetch("/api/v1/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: lockedQuestionId ?? questionId,
          startedAt,
          endedAt: now.toISOString(),
          durationSeconds,
          outcome,
          confidenceLevel,
          approachUsed: approachUsed.trim() || null,
          hintsUsed,
          viewedSolution,
          notes: notes.trim() || null,
        }),
      });
      setApproachUsed("");
      setNotes("");
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ["attempts"] });
    } finally {
      setBusy(false);
    }
  }

  const attempts = data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--text-muted)]">
          {attempts.length} recorded attempt(s)
        </p>
        <Button type="button" size="sm" onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "Record Attempt"}
        </Button>
      </div>

      {showForm && (
        <Card className="p-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            {!lockedQuestionId && (
              <select
                value={questionId}
                onChange={(e) => setQuestionId(e.target.value)}
                className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                {questionsForSelect.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title}
                  </option>
                ))}
              </select>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as AttemptOutcome)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                {Object.entries(ATTEMPT_OUTCOME_META).map(([k, meta]) => (
                  <option key={k} value={k}>
                    {meta.label}
                  </option>
                ))}
              </select>

              <select
                value={confidenceLevel}
                onChange={(e) => setConfidenceLevel(Number(e.target.value))}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                {CONFIDENCE_LEVELS.map((c) => (
                  <option key={c.level} value={c.level}>
                    {c.label}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min={0}
                max={600}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                placeholder="Minutes"
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
            </div>

            <input
              type="text"
              value={approachUsed}
              onChange={(e) => setApproachUsed(e.target.value)}
              placeholder="Approach used (e.g. Two Pointers O(n))"
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            />

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={hintsUsed}
                  onChange={(e) => setHintsUsed(e.target.checked)}
                />
                Hints used
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={viewedSolution}
                  onChange={(e) => setViewedSolution(e.target.checked)}
                />
                Viewed external solution
              </label>
            </div>

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Observations from this attempt..."
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
            />

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={busy}>
                {busy ? "Saving..." : "Save Attempt"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading ? (
        <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
          Loading attempt history...
        </Card>
      ) : attempts.length === 0 ? (
        <EmptyState
          icon={<History className="h-5 w-5" />}
          title="No attempts recorded yet"
          description="Record problem-solving attempts to track your solving time, hint usage, and confidence growth."
        />
      ) : (
        <div className="space-y-2.5">
          {attempts.map((a) => (
            <Card key={a.id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-1">
                  {!lockedQuestionId && (
                    <Link
                      href={`/questions/${a.question.slug}`}
                      className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-text)]"
                    >
                      {a.question.title}
                    </Link>
                  )}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge className={ATTEMPT_OUTCOME_META[a.outcome].colorClass}>
                      {ATTEMPT_OUTCOME_META[a.outcome].label}
                    </Badge>
                    <span className="inline-flex items-center gap-1 font-mono text-[var(--text-muted)]">
                      <Clock className="h-3 w-3" />
                      {Math.round(a.durationSeconds / 60)}m
                    </span>
                    {a.confidenceLevel && (
                      <span className="text-[var(--text-secondary)]">
                        Confidence {a.confidenceLevel}/5
                      </span>
                    )}
                    {a.approachUsed && (
                      <span className="text-[var(--text-secondary)]">
                        · {a.approachUsed}
                      </span>
                    )}
                  </div>
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {a.createdAt.slice(0, 16).replace("T", " ")}
                </span>
              </div>
              {a.notes && (
                <p className="mt-2 text-xs text-[var(--text-secondary)]">{a.notes}</p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
