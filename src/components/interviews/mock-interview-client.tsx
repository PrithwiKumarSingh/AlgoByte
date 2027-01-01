"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Play, Timer } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import {
  CONFIDENCE_LEVELS,
  DIFFICULTY_META,
  PROGRAMMING_LANGUAGES,
} from "@/lib/constants/dsa";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import type { Difficulty, ProgrammingLanguage } from "@prisma/client";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
      Loading interview editor...
    </div>
  ),
});

interface FilterOption {
  id: string;
  name: string;
  slug: string;
}

interface MockQuestionDetail {
  id: string;
  questionId: string;
  position: number;
  draftCode: string | null;
  draftLanguage: ProgrammingLanguage;
  selfSolved: boolean;
  solvedIndependently: boolean;
  hintsUsed: boolean;
  viewedSolution: boolean;
  confidenceLevel: number | null;
  question: {
    id: string;
    title: string;
    slug: string;
    description: string | null;
    difficulty: Difficulty;
  } | null;
}

interface MockInterviewDetail {
  id: string;
  title: string;
  targetCompany: string | null;
  durationMinutes: number;
  elapsedSeconds: number;
  status: string;
  questions: MockQuestionDetail[];
}

export function MockInterviewClient({
  sheets,
  patterns,
}: {
  sheets: FilterOption[];
  patterns: FilterOption[];
}) {
  const { resolvedTheme } = useTheme();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("60-Min Technical Mock Interview");
  const [targetCompany, setTargetCompany] = useState("");
  const [questionCount, setQuestionCount] = useState(2);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [difficulty, setDifficulty] = useState("");
  const [patternSlug, setPatternSlug] = useState("");
  const [sheetSlug, setSheetSlug] = useState("");

  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeQIdx, setActiveQIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [assessMode, setAssessMode] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data: history } = useQuery({
    queryKey: ["mock-interviews"],
    queryFn: async () => {
      const res = await fetch("/api/v1/mock-interviews");
      const json = await res.json();
      if (!res.ok || !json.success) return [];
      return json.data.interviews as Array<{
        id: string;
        title: string;
        targetCompany: string | null;
        durationMinutes: number;
        status: string;
        createdAt: string;
        questions: Array<{ selfSolved: boolean; solvedIndependently: boolean }>;
      }>;
    },
  });

  const { data: activeSession, refetch: refetchActive } = useQuery({
    queryKey: ["mock-interview-active", activeId],
    enabled: Boolean(activeId),
    queryFn: async () => {
      const res = await fetch(`/api/v1/mock-interviews/${activeId}`);
      const json = await res.json();
      if (!res.ok || !json.success) return null;
      return json.data.interview as MockInterviewDetail;
    },
  });

  useEffect(() => {
    if (!activeSession || activeSession.status !== "IN_PROGRESS" || assessMode) {
      return;
    }
    const id = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [activeSession, assessMode]);

  async function startInterview(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/v1/mock-interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          targetCompany: targetCompany.trim() || null,
          questionCount,
          durationMinutes,
          difficulty: difficulty || null,
          patternSlug: patternSlug || null,
          sheetSlug: sheetSlug || null,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setActiveId(json.data.interview.id);
        setActiveQIdx(0);
        setElapsedSec(0);
        setAssessMode(false);
        queryClient.invalidateQueries({ queryKey: ["mock-interviews"] });
      }
    } finally {
      setBusy(false);
    }
  }

  async function saveDraft(mqId: string, code: string, language: ProgrammingLanguage) {
    if (!activeSession) return;
    await fetch(`/api/v1/mock-interviews/${activeSession.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "SAVE_DRAFT",
        elapsedSeconds: elapsedSec,
        questionUpdate: {
          id: mqId,
          draftCode: code,
          draftLanguage: language,
        },
      }),
    });
  }

  async function completeAssessment(
    assessments: Array<{
      id: string;
      selfSolved: boolean;
      solvedIndependently: boolean;
      hintsUsed: boolean;
      viewedSolution: boolean;
      confidenceLevel: number;
    }>
  ) {
    if (!activeSession) return;
    setBusy(true);
    try {
      await fetch(`/api/v1/mock-interviews/${activeSession.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "COMPLETE",
          elapsedSeconds: elapsedSec,
          assessments,
        }),
      });
      setActiveId(null);
      setAssessMode(false);
      queryClient.invalidateQueries({ queryKey: ["mock-interviews"] });
    } finally {
      setBusy(false);
    }
  }

  const currentQ = activeSession?.questions[activeQIdx] ?? null;
  const remainingSec = activeSession
    ? Math.max(0, activeSession.durationMinutes * 60 - elapsedSec)
    : 0;

  return (
    <div className="space-y-6">
      {!activeSession && (
        <Card className="p-5">
          <form onSubmit={startInterview} className="space-y-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Configure Self-Assessed Mock Interview
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Session title"
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs sm:col-span-2"
              />
              <input
                type="text"
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
                placeholder="Target company (optional)"
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} Question{n > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
                <option value={90}>90 minutes</option>
              </select>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                <option value="">Any Difficulty</option>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
              <select
                value={patternSlug}
                onChange={(e) => setPatternSlug(e.target.value)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                <option value="">Any Pattern</option>
                {patterns.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={sheetSlug}
                onChange={(e) => setSheetSlug(e.target.value)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                <option value="">Any Sheet</option>
                {sheets.map((s) => (
                  <option key={s.id} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <Button type="submit" disabled={busy}>
              <Play className="h-4 w-4" />
              Start Mock Interview
            </Button>
          </form>
        </Card>
      )}

      {activeSession && !assessMode && currentQ && (
        <Card className="border-[var(--accent-primary)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-xs text-[var(--accent-text)]">
                ACTIVE INTERVIEW · Solutions & notes hidden
              </span>
              <h2 className="text-base font-semibold">{activeSession.title}</h2>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-tertiary)] px-3 py-1 font-mono text-xs font-semibold">
                <Timer className="h-3.5 w-3.5 text-amber-500" />
                {Math.floor(remainingSec / 60)}:
                {String(remainingSec % 60).padStart(2, "0")} left
              </span>
              <Button
                type="button"
                size="sm"
                onClick={() => setAssessMode(true)}
              >
                Finish & Self-Assess
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {activeSession.questions.map((mq, idx) => (
              <button
                key={mq.id}
                type="button"
                onClick={() => setActiveQIdx(idx)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  idx === activeQIdx
                    ? "bg-[var(--accent-primary)] text-white"
                    : "bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
                }`}
              >
                Q{idx + 1}: {mq.question?.title ?? "Question"}
              </button>
            ))}
          </div>

          {currentQ.question && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold">
                  {currentQ.question.title}
                </h3>
                <Badge className={DIFFICULTY_META[currentQ.question.difficulty].badgeClass}>
                  {DIFFICULTY_META[currentQ.question.difficulty].label}
                </Badge>
              </div>
              {currentQ.question.description && (
                <p className="text-xs text-[var(--text-secondary)]">
                  {currentQ.question.description}
                </p>
              )}

              <div className="h-72 overflow-hidden rounded-md border border-[var(--border-subtle)]">
                <MonacoEditor
                  height="288px"
                  language={
                    PROGRAMMING_LANGUAGES[currentQ.draftLanguage].monacoId
                  }
                  theme={resolvedTheme === "dark" ? "vs-dark" : "light"}
                  value={
                    currentQ.draftCode ??
                    PROGRAMMING_LANGUAGES[currentQ.draftLanguage].starterCode
                  }
                  onChange={(val) => {
                    saveDraft(currentQ.id, val ?? "", currentQ.draftLanguage);
                    refetchActive();
                  }}
                  options={{ minimap: { enabled: false }, fontSize: 13 }}
                />
              </div>
            </div>
          )}
        </Card>
      )}

      {activeSession && assessMode && (
        <SelfAssessmentForm
          questions={activeSession.questions}
          busy={busy}
          onSubmit={completeAssessment}
        />
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Mock Interview History (Self-Assessed)
        </h2>
        {(history ?? []).length === 0 ? (
          <EmptyState
            icon={<Clock className="h-5 w-5" />}
            title="No mock interviews completed yet"
            description="Configure a timed mock interview above to practice under realistic conditions."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {(history ?? []).map((item) => {
              const solvedCount = item.questions.filter((q) => q.selfSolved).length;
              return (
                <Card key={item.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold">{item.title}</h3>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {item.createdAt.slice(0, 10)} · {item.durationMinutes}m · Self-Assessed
                      </p>
                    </div>
                    <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-primary)]">
                      {item.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Self-reported solved: {solvedCount} / {item.questions.length}
                  </p>
                  {item.status !== "COMPLETED" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveId(item.id)}
                    >
                      Resume Session
                    </Button>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function SelfAssessmentForm({
  questions,
  busy,
  onSubmit,
}: {
  questions: MockQuestionDetail[];
  busy: boolean;
  onSubmit: (
    assessments: Array<{
      id: string;
      selfSolved: boolean;
      solvedIndependently: boolean;
      hintsUsed: boolean;
      viewedSolution: boolean;
      confidenceLevel: number;
    }>
  ) => void;
}) {
  const [rows, setRows] = useState(() =>
    questions.map((q) => ({
      id: q.id,
      title: q.question?.title ?? "Question",
      selfSolved: false,
      solvedIndependently: false,
      hintsUsed: false,
      viewedSolution: false,
      confidenceLevel: 3,
    }))
  );

  return (
    <Card className="p-5 space-y-4">
      <h2 className="text-base font-semibold">
        Post-Interview Self-Assessment
      </h2>
      <div className="space-y-3">
        {rows.map((r, idx) => (
          <div
            key={r.id}
            className="rounded-md border border-[var(--border-subtle)] p-3 space-y-2 text-xs"
          >
            <p className="font-semibold">{r.title}</p>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={r.selfSolved}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, selfSolved: e.target.checked } : x
                      )
                    )
                  }
                />
                Self-reported solved
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={r.solvedIndependently}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((x, i) =>
                        i === idx
                          ? { ...x, solvedIndependently: e.target.checked }
                          : x
                      )
                    )
                  }
                />
                Solved independently
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={r.hintsUsed}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, hintsUsed: e.target.checked } : x
                      )
                    )
                  }
                />
                Hints used
              </label>
            </div>
            <select
              value={r.confidenceLevel}
              onChange={(e) =>
                setRows((prev) =>
                  prev.map((x, i) =>
                    i === idx
                      ? { ...x, confidenceLevel: Number(e.target.value) }
                      : x
                  )
                )
              }
              className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 text-xs"
            >
              {CONFIDENCE_LEVELS.map((c) => (
                <option key={c.level} value={c.level}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <Button type="button" disabled={busy} onClick={() => onSubmit(rows)}>
        <CheckCircle2 className="h-4 w-4" />
        Submit Self-Assessment
      </Button>
    </Card>
  );
}
