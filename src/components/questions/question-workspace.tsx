"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  CalendarPlus,
  ExternalLink,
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
    "editors" | "mistakes" | "attempts"
  >("editors");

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
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/questions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Question Explorer
        </Link>

        <div className="flex items-center gap-2">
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
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)]">
        {[
          { id: "editors", label: "Code & Notes" },
          { id: "mistakes", label: "Mistakes (Error Book)" },
          { id: "attempts", label: "Attempt History" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() =>
              setWorkspaceSection(tab.id as "editors" | "mistakes" | "attempts")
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

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className={activeTab === "code" ? "block" : "hidden lg:block"}>
              <MonacoSolutionEditor
                questionId={question.id}
                initialSolutions={question.solutions}
              />
            </div>
            <div className={activeTab === "notes" ? "block" : "hidden lg:block"}>
              <TiptapNotesEditor
                questionId={question.id}
                initialContent={(question.note?.content as Record<string, unknown>) ?? null}
              />
            </div>
          </div>
        </>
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
