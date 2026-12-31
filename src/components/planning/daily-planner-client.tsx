"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  SkipForward,
  Sparkles,
} from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";

interface PlanItem {
  id: string;
  title: string;
  startDate: string;
  targetDate: string;
  interviewDate: string | null;
  selectedSheetIds: string[];
  dailyStudyMinutes: number;
  dailyNewTarget: number;
  dailyRevisionTarget: number;
  status: "ACTIVE" | "PAUSED" | "COMPLETED" | "ARCHIVED";
}

interface TaskItem {
  id: string;
  title: string;
  taskType: string;
  scheduledDate: string;
  estimatedMinutes: number;
  status: "PENDING" | "COMPLETED" | "SKIPPED" | "RESCHEDULED";
  question: { id: string; title: string; slug: string; difficulty: string } | null;
}

export function DailyPlannerClient({
  sheets,
}: {
  sheets: Array<{ id: string; name: string }>;
}) {
  const queryClient = useQueryClient();
  const [showConfig, setShowConfig] = useState(false);
  const [title, setTitle] = useState("Interview Preparation Plan");
  const [startDate, setStartDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [targetDate, setTargetDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 45);
    return d.toISOString().slice(0, 10);
  });
  const [selectedSheetIds, setSelectedSheetIds] = useState<string[]>(
    sheets[0] ? [sheets[0].id] : []
  );
  const [dailyNewTarget, setDailyNewTarget] = useState(3);
  const [dailyRevisionTarget, setDailyRevisionTarget] = useState(2);
  const [dailyStudyMinutes, setDailyStudyMinutes] = useState(90);

  const [customTaskTitle, setCustomTaskTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["planner"],
    queryFn: async () => {
      const res = await fetch("/api/v1/planner");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error("Failed to load planner");
      return json.data as {
        plan: PlanItem | null;
        feasibility: {
          remainingUniqueQuestions: number;
          availableStudyDays: number;
          requiredDailyRate: number;
          isUnrealistic: boolean;
          warningMessage: string | null;
        } | null;
        todayTasks: TaskItem[];
        missedTasks: TaskItem[];
        upcomingTasks: TaskItem[];
      };
    },
  });

  async function handleSavePlan(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      await fetch("/api/v1/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: data?.plan?.id,
          title,
          startDate: new Date(`${startDate}T00:00:00Z`).toISOString(),
          targetDate: new Date(`${targetDate}T23:59:59Z`).toISOString(),
          selectedSheetIds,
          dailyNewTarget,
          dailyRevisionTarget,
          dailyStudyMinutes,
          timezone: tz,
        }),
      });
      setShowConfig(false);
      queryClient.invalidateQueries({ queryKey: ["planner"] });
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateToday() {
    setBusy(true);
    try {
      await fetch("/api/v1/planner", { method: "PUT" });
      queryClient.invalidateQueries({ queryKey: ["planner"] });
    } finally {
      setBusy(false);
    }
  }

  async function handleRescheduleMissed() {
    setBusy(true);
    try {
      await fetch("/api/v1/planner?action=reschedule-missed", { method: "PUT" });
      queryClient.invalidateQueries({ queryKey: ["planner"] });
    } finally {
      setBusy(false);
    }
  }

  async function handleTogglePlanStatus() {
    if (!data?.plan) return;
    setBusy(true);
    try {
      await fetch("/api/v1/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: data.plan.id,
          title: data.plan.title,
          startDate: data.plan.startDate,
          targetDate: data.plan.targetDate,
          selectedSheetIds: data.plan.selectedSheetIds,
          dailyNewTarget: data.plan.dailyNewTarget,
          dailyRevisionTarget: data.plan.dailyRevisionTarget,
          dailyStudyMinutes: data.plan.dailyStudyMinutes,
          status: data.plan.status === "ACTIVE" ? "PAUSED" : "ACTIVE",
        }),
      });
      queryClient.invalidateQueries({ queryKey: ["planner"] });
    } finally {
      setBusy(false);
    }
  }

  async function handleAddCustomTask(e: React.FormEvent) {
    e.preventDefault();
    if (!customTaskTitle.trim()) return;
    setBusy(true);
    try {
      await fetch("/api/v1/planner/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: data?.plan?.id ?? null,
          title: customTaskTitle.trim(),
          taskType: "CUSTOM",
          scheduledDate: new Date().toISOString(),
          estimatedMinutes: 30,
        }),
      });
      setCustomTaskTitle("");
      queryClient.invalidateQueries({ queryKey: ["planner"] });
    } finally {
      setBusy(false);
    }
  }

  async function handleTaskPatch(
    id: string,
    status: "COMPLETED" | "SKIPPED" | "PENDING"
  ) {
    await fetch(`/api/v1/planner/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    queryClient.invalidateQueries({ queryKey: ["planner"] });
  }

  const plan = data?.plan;
  const feasibility = data?.feasibility;
  const todayTasks = data?.todayTasks ?? [];
  const missedTasks = data?.missedTasks ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowConfig((s) => !s)}
          >
            <Calendar className="h-4 w-4" />
            {plan ? "Configure Plan" : "Create Preparation Plan"}
          </Button>
          {plan && (
            <>
              <Button
                type="button"
                size="sm"
                disabled={busy || plan.status !== "ACTIVE"}
                onClick={handleGenerateToday}
              >
                <Sparkles className="h-4 w-4" />
                Generate Today&apos;s Tasks
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={handleTogglePlanStatus}
              >
                {plan.status === "ACTIVE" ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Pause Plan
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Resume Plan
                  </>
                )}
              </Button>
            </>
          )}
        </div>

        {feasibility && (
          <div className="text-xs text-[var(--text-muted)]">
            {feasibility.remainingUniqueQuestions} unique questions remaining ·{" "}
            {feasibility.availableStudyDays} study days ·{" "}
            {feasibility.requiredDailyRate}/day needed
          </div>
        )}
      </div>

      {feasibility?.isUnrealistic && feasibility.warningMessage && (
        <div className="flex items-start gap-2.5 rounded-md border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{feasibility.warningMessage}</span>
        </div>
      )}

      {(showConfig || (!isLoading && !plan)) && (
        <Card className="p-5">
          <form onSubmit={handleSavePlan} className="space-y-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {plan ? "Update Preparation Plan" : "Set Up Your Preparation Plan"}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Plan title"
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
              <input
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
                  Daily New Questions Target
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={dailyNewTarget}
                  onChange={(e) => setDailyNewTarget(Number(e.target.value))}
                  className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
                  Daily Revisions Target
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={dailyRevisionTarget}
                  onChange={(e) => setDailyRevisionTarget(Number(e.target.value))}
                  className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
                  Daily Study Minutes
                </label>
                <input
                  type="number"
                  min={15}
                  max={600}
                  value={dailyStudyMinutes}
                  onChange={(e) => setDailyStudyMinutes(Number(e.target.value))}
                  className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] text-[var(--text-muted)]">
                Selected DSA Sheets
              </label>
              <div className="flex flex-wrap gap-2">
                {sheets.map((s) => {
                  const active = selectedSheetIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setSelectedSheetIds((prev) =>
                          active ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                        )
                      }
                      className={`rounded-md border px-2.5 py-1 text-xs cursor-pointer ${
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
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={busy}>
                Save Preparation Plan
              </Button>
            </div>
          </form>
        </Card>
      )}

      {missedTasks.length > 0 && (
        <Card className="border-amber-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              {missedTasks.length} unfinished task(s) from earlier days
            </span>
            <p className="text-[var(--text-secondary)]">
              Unfinished tasks are never silently deleted. Reschedule them to today when ready.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={handleRescheduleMissed}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reschedule to Today
          </Button>
        </Card>
      )}

      {/* Custom Task Input */}
      <Card className="p-4">
        <form onSubmit={handleAddCustomTask} className="flex gap-2">
          <input
            type="text"
            value={customTaskTitle}
            onChange={(e) => setCustomTaskTitle(e.target.value)}
            placeholder="Add a custom study task for today..."
            className="h-9 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
          />
          <Button type="submit" size="sm" disabled={busy || !customTaskTitle.trim()}>
            <Plus className="h-4 w-4" />
            Add Task
          </Button>
        </form>
      </Card>

      {/* Today's Tasks */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Today&apos;s Tasks ({todayTasks.filter((t) => t.status === "COMPLETED").length}/
          {todayTasks.length})
        </h2>

        {todayTasks.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-5 w-5" />}
            title="No tasks scheduled for today"
            description="Click Generate Today's Tasks or add a custom study task above."
          />
        ) : (
          <div className="space-y-2">
            {todayTasks.map((task) => (
              <Card
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {task.question ? (
                      <Link
                        href={`/questions/${task.question.slug}`}
                        className={`text-sm font-medium hover:text-[var(--accent-text)] ${
                          task.status === "COMPLETED"
                            ? "line-through text-[var(--text-muted)]"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {task.title}
                      </Link>
                    ) : (
                      <span
                        className={`text-sm font-medium ${
                          task.status === "COMPLETED"
                            ? "line-through text-[var(--text-muted)]"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {task.title}
                      </span>
                    )}
                    <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">
                      {task.taskType}
                    </Badge>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      ~{task.estimatedMinutes}m
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={task.status === "COMPLETED" ? "secondary" : "outline"}
                    onClick={() =>
                      handleTaskPatch(
                        task.id,
                        task.status === "COMPLETED" ? "PENDING" : "COMPLETED"
                      )
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    {task.status === "COMPLETED" ? "Done" : "Complete"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => handleTaskPatch(task.id, "SKIPPED")}
                    title="Skip task"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
