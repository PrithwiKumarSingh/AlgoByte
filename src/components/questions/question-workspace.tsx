"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  CalendarPlus,
  ExternalLink,
  Maximize2,
  Minimize2,
  RotateCcw,
} from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import {
  CONFIDENCE_LEVELS,
  DIFFICULTY_META,
  QUESTION_STATUS_META,
} from "@/lib/constants/dsa";
import {
  MonacoSolutionEditor,
  type SavedSolutionItem,
} from "@/components/editors/monaco-solution-editor";
import { TiptapNotesEditor } from "@/components/editors/tiptap-notes-editor";
import { ErrorBookPanel } from "@/components/questions/error-book-panel";
import { AttemptHistoryPanel } from "@/components/questions/attempt-history-panel";
import { ProblemTimer } from "@/components/questions/problem-timer";
import { SolutionDiffViewer } from "@/components/editors/solution-diff-viewer";
import { TestCasesPanel } from "@/components/questions/test-cases-panel";
import type { Difficulty, QuestionStatus } from "@prisma/client";

export interface WorkspaceQuestionData {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  difficulty: Difficulty;
  problemUrl: string | null;
  topics: Array<{ id: string; name: string; slug: string }>;
  patterns: Array<{ id: string; name: string; slug: string }>;
  companies: Array<{ id: string; name: string; slug: string }>;
  progress: {
    status: QuestionStatus;
    confidenceLevel: number | null;
    revisionCount: number;
  };
  isBookmarked: boolean;
  solutions: SavedSolutionItem[];
  note: { content: unknown } | null;
}

export function QuestionWorkspace({
  question,
}: {
  question: WorkspaceQuestionData;
}) {
  const [status, setStatus] = useState<QuestionStatus>(question.progress.status);
  const [confidence, setConfidence] = useState<number>(
    question.progress.confidenceLevel ?? 3
  );
  const [revisionCount, setRevisionCount] = useState(question.progress.revisionCount);
  const [bookmarked, setBookmarked] = useState(question.isBookmarked);
  const [scheduledToast, setScheduledToast] = useState(false);
  const [activeTab, setActiveTab] = useState<"code" | "notes">("code");
  const [workspaceSection, setWorkspaceSection] = useState<
    "editors" | "compare" | "test-cases" | "mistakes" | "attempts"
  >("editors");
  const [focusMode, setFocusMode] = useState(false);
  const [focusLayout, setFocusLayout] = useState<"split" | "code" | "notes">("split");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && focusMode) {
        setFocusMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focusMode]);

  async function updateProgress(
    nextStatus: QuestionStatus,
    nextConfidence = confidence,
    markRevised = false
  ) {
    setStatus(nextStatus);
    setConfidence(nextConfidence);
    if (markRevised) setRevisionCount((c) => c + 1);

    await fetch("/api/v1/progress", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: question.id,
        status: nextStatus,
        confidenceLevel: nextConfidence,
        markRevised,
      }),
    });
  }

  async function toggleBookmark() {
    setBookmarked((b) => !b);
    await fetch("/api/v1/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: question.id }),
    });
  }

  async function scheduleRevision() {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    await fetch("/api/v1/revision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: question.id,
        action: "SCHEDULE",
        intervalDays: 1,
        timezone: tz,
      }),
    });
    setScheduledToast(true);
    setTimeout(() => setScheduledToast(false), 2500);
  }

  return (
    <div
      className={
        focusMode
          ? "fixed inset-0 z-50 overflow-y-auto bg-[var(--bg-primary)] p-4 sm:p-6 space-y-5"
          : "space-y-6"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/questions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Question Explorer
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <ProblemTimer questionId={question.id} />
          <Button
            type="button"
            variant={focusMode ? "primary" : "outline"}
            size="sm"
            onClick={() => setFocusMode((f) => !f)}
            title="Toggle distraction-free focus mode (Esc to exit)"
          >
            {focusMode ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                Exit Focus (Esc)
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                Focus Mode
              </>
            )}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={toggleBookmark}>
            <Bookmark
              className={`h-3.5 w-3.5 ${bookmarked ? "text-amber-500" : ""}`}
              fill={bookmarked ? "currentColor" : "none"}
            />
            {bookmarked ? "Bookmarked" : "Bookmark"}
          </Button>
          {question.problemUrl && (
            <a
              href={question.problemUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              External Problem
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Problem Header & Status Controls */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold text-[var(--text-primary)]">
                {question.title}
              </h1>
              <Badge className={DIFFICULTY_META[question.difficulty].badgeClass}>
                {DIFFICULTY_META[question.difficulty].label}
              </Badge>
            </div>
            {question.description && (
              <p className="max-w-3xl text-sm text-[var(--text-secondary)]">
                {question.description}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {question.patterns.map((p) => (
                <Badge
                  key={p.id}
                  className="bg-[var(--accent-soft)] text-[var(--accent-text)]"
                >
                  {p.name}
                </Badge>
              ))}
              {question.topics.map((t) => (
                <Badge
                  key={t.id}
                  className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
                >
                  {t.name}
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              value={status}
              onChange={(e) => updateProgress(e.target.value as QuestionStatus)}
              aria-label="Question status"
              className={`h-9 rounded-md px-3 text-xs font-medium ${QUESTION_STATUS_META[status].colorClass}`}
            >
              {Object.entries(QUESTION_STATUS_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>

            <select
              value={confidence}
              onChange={(e) => updateProgress(status, Number(e.target.value))}
              aria-label="Confidence level"
              className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
            >
              {CONFIDENCE_LEVELS.map((lvl) => (
                <option key={lvl.level} value={lvl.level}>
                  {lvl.label}
                </option>
              ))}
            </select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => updateProgress(status, confidence, true)}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Revised ({revisionCount})
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              onClick={scheduleRevision}
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              {scheduledToast ? "Scheduled (1d)" : "Add to Revision"}
            </Button>
          </div>
        </div>
      </Card>

      {/* Workspace Section Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)]">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "editors", label: "Code & Notes" },
            { id: "compare", label: "Compare & Versions" },
            { id: "test-cases", label: "Test Cases" },
            { id: "mistakes", label: "Mistakes (Error Book)" },
            { id: "attempts", label: "Attempt History" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setWorkspaceSection(
                  tab.id as
                    | "editors"
                    | "compare"
                    | "test-cases"
                    | "mistakes"
                    | "attempts"
                )
              }
              className={`border-b-2 px-4 py-2 text-xs font-medium cursor-pointer ${
                workspaceSection === tab.id
                  ? "border-[var(--accent-primary)] text-[var(--text-primary)]"
                  : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {workspaceSection === "editors" && (
          <div className="hidden items-center gap-1 pb-1 lg:flex">
            {(["split", "code", "notes"] as const).map((layout) => (
              <button
                key={layout}
                type="button"
                onClick={() => setFocusLayout(layout)}
                className={`rounded px-2 py-1 text-[11px] capitalize cursor-pointer ${
                  focusLayout === layout
                    ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                {layout}
              </button>
            ))}
          </div>
        )}
      </div>

      {workspaceSection === "editors" && (
        <>
          {/* Mobile Tab Switcher + Desktop Side-by-Side */}
          <div className="flex gap-2 border-b border-[var(--border-subtle)] lg:hidden">
            <button
              type="button"
              onClick={() => setActiveTab("code")}
              className={`border-b-2 px-4 py-2 text-xs font-medium ${
                activeTab === "code"
                  ? "border-[var(--accent-primary)] text-[var(--text-primary)]"
                  : "border-transparent text-[var(--text-muted)]"
              }`}
            >
              Code Solution
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("notes")}
              className={`border-b-2 px-4 py-2 text-xs font-medium ${
                activeTab === "notes"
                  ? "border-[var(--accent-primary)] text-[var(--text-primary)]"
                  : "border-transparent text-[var(--text-muted)]"
              }`}
            >
              Logic & Notes
            </button>
          </div>

          <div
            className={`grid grid-cols-1 gap-6 ${
              focusLayout === "split" ? "lg:grid-cols-2" : "lg:grid-cols-1"
            }`}
          >
            {(focusLayout === "split" || focusLayout === "code") && (
              <div className={activeTab === "code" ? "block" : "hidden lg:block"}>
                <MonacoSolutionEditor
                  questionId={question.id}
                  initialSolutions={question.solutions}
                />
              </div>
            )}
            {(focusLayout === "split" || focusLayout === "notes") && (
              <div className={activeTab === "notes" ? "block" : "hidden lg:block"}>
                <TiptapNotesEditor
                  questionId={question.id}
                  initialContent={
                    (question.note?.content as Record<string, unknown>) ?? null
                  }
                />
              </div>
            )}
          </div>
        </>
      )}

      {workspaceSection === "compare" && (
        <SolutionDiffViewer solutions={question.solutions} />
      )}

      {workspaceSection === "test-cases" && (
        <TestCasesPanel questionId={question.id} />
      )}

      {workspaceSection === "mistakes" && (
        <ErrorBookPanel lockedQuestionId={question.id} />
      )}

      {workspaceSection === "attempts" && (
        <AttemptHistoryPanel lockedQuestionId={question.id} />
      )}
    </div>
  );
}
