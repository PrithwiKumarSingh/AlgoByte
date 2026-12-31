"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  Play,
  SkipForward,
  Trash2,
} from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import {
  CONFIDENCE_LEVELS,
  DIFFICULTY_META,
  REVISION_FEEDBACK_META,
} from "@/lib/constants/dsa";
import type { Difficulty, RevisionFeedback } from "@prisma/client";

interface FilterOption {
  id: string;
  name: string;
  slug: string;
}

interface ScheduleEntry {
  id: string;
  questionId: string;
  nextReviewAt: string;
  intervalDays: number;
  repetitionCount: number;
  status: string;
  question: {
    id: string;
    title: string;
    slug: string;
    difficulty: Difficulty;
    problemUrl: string | null;
    patterns: Array<{ pattern: { name: string } }>;
  };
}

interface RevisionHistoryEntry {
  id: string;
  feedback: RevisionFeedback;
  durationSeconds: number;
  nextInterval: number;
  createdAt: string;
  question: { id: string; title: string; slug: string; difficulty: Difficulty };
}

export function RevisionDashboard({
  sheets,
  patterns,
  topics,
}: {
  sheets: FilterOption[];
  patterns: FilterOption[];
  topics: FilterOption[];
}) {
  const queryClient = useQueryClient();
  const [sheetSlug, setSheetSlug] = useState("");
  const [patternSlug, setPatternSlug] = useState("");
  const [topicSlug, setTopicSlug] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [activeBucket, setActiveBucket] = useState<
    "due" | "upcoming" | "completed" | "history"
  >("due");

  // Focused Revision Session state
  const [sessionQueue, setSessionQueue] = useState<ScheduleEntry[]>([]);
  const [sessionIdx, setSessionIdx] = useState(0);
  const [sessionActive, setSessionActive] = useState(false);
  const [revealSolution, setRevealSolution] = useState(false);
  const [sessionStartMs, setSessionStartMs] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [sessionConfidence, setSessionConfidence] = useState(4);
  const [sessionNotes, setSessionNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!sessionActive) return;
    const id = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - sessionStartMs) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [sessionActive, sessionStartMs]);

  const params = new URLSearchParams();
  if (sheetSlug) params.set("sheetSlug", sheetSlug);
  if (patternSlug) params.set("patternSlug", patternSlug);
  if (topicSlug) params.set("topicSlug", topicSlug);
  if (difficulty) params.set("difficulty", difficulty);

  const { data, isLoading } = useQuery({
    queryKey: ["revision-dashboard", params.toString()],
    queryFn: async () => {
      const res = await fetch(`/api/v1/revision?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error("Failed to load revisions");
      return json.data as {
        overdue: ScheduleEntry[];
        today: ScheduleEntry[];
        upcoming: ScheduleEntry[];
        completed: ScheduleEntry[];
        history: RevisionHistoryEntry[];
        stats: {
          totalScheduled: number;
          overdueCount: number;
          todayCount: number;
          upcomingCount: number;
          completedCount: number;
          totalEvents: number;
        };
      };
    },
  });

  const dueQueue = [...(data?.overdue ?? []), ...(data?.today ?? [])];

  function startFocusedSession(items: ScheduleEntry[]) {
    if (items.length === 0) return;
    setSessionQueue(items);
    setSessionIdx(0);
    setRevealSolution(false);
    setSessionNotes("");
    setSessionStartMs(Date.now());
    setElapsedSec(0);
    setSessionActive(true);
  }

  async function submitSessionFeedback(feedback: RevisionFeedback) {
    const current = sessionQueue[sessionIdx];
    if (!current) return;
    setSubmitting(true);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      await fetch("/api/v1/revision", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: current.questionId,
          feedback,
          durationSeconds: elapsedSec,
          confidenceLevel: sessionConfidence,
          notes: sessionNotes.trim() || null,
          timezone: tz,
          idempotencyKey: `rev_${current.questionId}_${sessionStartMs}`,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ["revision-dashboard"] });

      if (sessionIdx + 1 < sessionQueue.length) {
        setSessionIdx((i) => i + 1);
        setRevealSolution(false);
        setSessionNotes("");
        setSessionStartMs(Date.now());
        setElapsedSec(0);
      } else {
        setSessionActive(false);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleScheduleAction(
    questionId: string,
    action: "POSTPONE" | "SKIP" | "REMOVE"
  ) {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    await fetch("/api/v1/revision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId, action, intervalDays: 1, timezone: tz }),
    });
    queryClient.invalidateQueries({ queryKey: ["revision-dashboard"] });
  }

  const currentSessionItem = sessionQueue[sessionIdx];

  return (
    <div className="space-y-5">
      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Overdue</p>
          <p className="mt-1 text-xl font-semibold text-red-500">
            {data?.stats.overdueCount ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Due Today</p>
          <p className="mt-1 text-xl font-semibold text-amber-500">
            {data?.stats.todayCount ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Upcoming</p>
          <p className="mt-1 text-xl font-semibold text-[var(--text-primary)]">
            {data?.stats.upcomingCount ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Mastered / Completed</p>
          <p className="mt-1 text-xl font-semibold text-emerald-500">
            {data?.stats.completedCount ?? 0}
          </p>
        </Card>
      </div>

      {/* Focused Revision Session */}
      {sessionActive && currentSessionItem && (
        <Card className="border-[var(--accent-primary)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-xs text-[var(--accent-text)]">
                FOCUSED REVISION SESSION · {sessionIdx + 1} / {sessionQueue.length}
              </span>
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                {currentSessionItem.question.title}
              </h3>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-tertiary)] px-2.5 py-1 font-mono text-xs">
                <Clock className="h-3.5 w-3.5" />
                {Math.floor(elapsedSec / 60)}:
                {String(elapsedSec % 60).padStart(2, "0")}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setSessionActive(false)}
              >
                End Session
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setRevealSolution((r) => !r)}
            >
              <Eye className="h-3.5 w-3.5" />
              {revealSolution ? "Hide Workspace Link" : "Reveal Solution & Notes"}
            </Button>
            {revealSolution && (
              <Link
                href={`/questions/${currentSessionItem.question.slug}`}
                target="_blank"
                className="text-xs font-medium text-[var(--accent-text)] underline"
              >
                Open Saved Solution & Notes ↗
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={sessionConfidence}
              onChange={(e) => setSessionConfidence(Number(e.target.value))}
              className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            >
              {CONFIDENCE_LEVELS.map((c) => (
                <option key={c.level} value={c.level}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="Optional revision note..."
              className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              Object.entries(REVISION_FEEDBACK_META) as Array<
                [RevisionFeedback, { label: string; defaultDays: number }]
              >
            ).map(([key, meta]) => (
              <Button
                key={key}
                type="button"
                size="sm"
                variant={key === "MASTERED" ? "primary" : "outline"}
                disabled={submitting}
                onClick={() => submitSessionFeedback(key)}
              >
                {meta.label} ({meta.defaultDays}d)
              </Button>
            ))}
          </div>
        </Card>
      )}

      {/* Filters & Bucket Tabs */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "due", label: `Due (${dueQueue.length})` },
              { id: "upcoming", label: `Upcoming (${data?.upcoming.length ?? 0})` },
              { id: "completed", label: `Completed (${data?.completed.length ?? 0})` },
              { id: "history", label: `History (${data?.history.length ?? 0})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  setActiveBucket(tab.id as "due" | "upcoming" | "completed" | "history")
                }
                className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  activeBucket === tab.id
                    ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            disabled={dueQueue.length === 0 || sessionActive}
            onClick={() => startFocusedSession(dueQueue)}
          >
            <Play className="h-3.5 w-3.5" />
            Start Revision Session ({dueQueue.length})
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
          <select
            value={sheetSlug}
            onChange={(e) => setSheetSlug(e.target.value)}
            className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
          >
            <option value="">All Sheets</option>
            {sheets.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={patternSlug}
            onChange={(e) => setPatternSlug(e.target.value)}
            className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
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
            className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
          >
            <option value="">All Topics</option>
            {topics.map((t) => (
              <option key={t.id} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
          >
            <option value="">All Difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </div>
      </Card>

      {/* Content */}
      {isLoading ? (
        <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
          Loading spaced repetition schedule...
        </Card>
      ) : activeBucket === "history" ? (
        <Card className="divide-y divide-[var(--border-subtle)]">
          {(data?.history ?? []).length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-muted)]">
              No completed revision events yet.
            </div>
          ) : (
            data?.history.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
              >
                <div>
                  <Link
                    href={`/questions/${ev.question.slug}`}
                    className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-text)]"
                  >
                    {ev.question.title}
                  </Link>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {REVISION_FEEDBACK_META[ev.feedback].label} · Next in{" "}
                    {ev.nextInterval}d
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {ev.createdAt.slice(0, 10)}
                </span>
              </div>
            ))
          )}
        </Card>
      ) : (
        (() => {
          const list =
            activeBucket === "due"
              ? dueQueue
              : activeBucket === "upcoming"
                ? data?.upcoming ?? []
                : data?.completed ?? [];

          if (list.length === 0) {
            return (
              <EmptyState
                icon={<CalendarClock className="h-5 w-5" />}
                title="No questions in this revision bucket"
                description="Schedule solved questions from any Question Workspace to build your spaced repetition queue."
              />
            );
          }

          return (
            <div className="space-y-2.5">
              {list.map((item) => (
                <Card
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/questions/${item.question.slug}`}
                        className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-text)]"
                      >
                        {item.question.title}
                      </Link>
                      <Badge
                        className={
                          DIFFICULTY_META[item.question.difficulty].badgeClass
                        }
                      >
                        {DIFFICULTY_META[item.question.difficulty].label}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Next review: {item.nextReviewAt.slice(0, 10)} · Interval:{" "}
                      {item.intervalDays}d · Revisions: {item.repetitionCount}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => startFocusedSession([item])}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      Revise Now
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        handleScheduleAction(item.questionId, "POSTPONE")
                      }
                      title="Postpone 1 day"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        handleScheduleAction(item.questionId, "REMOVE")
                      }
                      title="Remove from schedule"
                      className="text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          );
        })()
      )}
    </div>
  );
}
