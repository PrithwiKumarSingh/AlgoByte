"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, CheckCircle2, Pause, Play, Plus, Target } from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import type { GoalStatus, GoalType } from "@prisma/client";

interface GoalItem {
  id: string;
  title: string;
  goalType: GoalType;
  targetCount: number;
  currentCount: number;
  percentage: number;
  deadline: string | null;
  status: GoalStatus;
}

export function GoalsClient({
  sheets,
  patterns,
}: {
  sheets: Array<{ id: string; name: string }>;
  patterns: Array<{ id: string; name: string }>;
}) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [goalType, setGoalType] = useState<GoalType>("CUSTOM_DEADLINE");
  const [targetCount, setTargetCount] = useState(50);
  const [targetSheetId, setTargetSheetId] = useState("");
  const [targetPatternId, setTargetPatternId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["goals"],
    queryFn: async () => {
      const res = await fetch("/api/v1/goals");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error("Failed to load goals");
      return json.data.goals as GoalItem[];
    },
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await fetch("/api/v1/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          goalType,
          targetCount,
          targetSheetId: targetSheetId || null,
          targetPatternId: targetPatternId || null,
          deadline: deadline ? new Date(`${deadline}T23:59:59Z`).toISOString() : null,
        }),
      });
      setTitle("");
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ["goals"] });
    } finally {
      setBusy(false);
    }
  }

  async function handlePatch(id: string, status: GoalStatus) {
    await fetch(`/api/v1/goals/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    queryClient.invalidateQueries({ queryKey: ["goals"] });
  }

  const goals = data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button type="button" size="sm" onClick={() => setShowForm((s) => !s)}>
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "Create Goal"}
        </Button>
      </div>

      {showForm && (
        <Card className="p-5">
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Goal title (e.g. Solve 50 Medium questions)"
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
              <select
                value={goalType}
                onChange={(e) => setGoalType(e.target.value as GoalType)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                <option value="CUSTOM_DEADLINE">Custom Deadline Goal</option>
                <option value="DAILY">Daily Goal</option>
                <option value="WEEKLY">Weekly Goal</option>
                <option value="MONTHLY">Monthly Goal</option>
                <option value="SHEET_COMPLETION">Sheet Completion</option>
                <option value="PATTERN_COMPLETION">Pattern Completion</option>
                <option value="DIFFICULTY_TARGET">Difficulty Target</option>
              </select>
              <input
                type="number"
                min={1}
                max={2000}
                value={targetCount}
                onChange={(e) => setTargetCount(Number(e.target.value))}
                placeholder="Target count"
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {goalType === "SHEET_COMPLETION" && (
                <select
                  value={targetSheetId}
                  onChange={(e) => setTargetSheetId(e.target.value)}
                  className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
                >
                  <option value="">Select Sheet...</option>
                  {sheets.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
              {goalType === "PATTERN_COMPLETION" && (
                <select
                  value={targetPatternId}
                  onChange={(e) => setTargetPatternId(e.target.value)}
                  className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
                >
                  <option value="">Select Pattern...</option>
                  {patterns.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={busy}>
                Save Goal
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading ? (
        <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
          Loading goals...
        </Card>
      ) : goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-5 w-5" />}
          title="No preparation goals yet"
          description="Set measurable targets for sheets, patterns, or weekly question counts."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {goals.map((g) => (
            <Card key={g.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {g.title}
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {g.goalType} {g.deadline ? `· Due ${g.deadline.slice(0, 10)}` : ""}
                  </p>
                </div>
                <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-primary)]">
                  {g.status}
                </Badge>
              </div>

              <div className="space-y-1.5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                    style={{ width: `${g.percentage}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-[var(--text-muted)]">
                  <span>
                    {g.currentCount} / {g.targetCount}
                  </span>
                  <span className="font-mono">{g.percentage}%</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 pt-1">
                {g.status === "ACTIVE" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handlePatch(g.id, "PAUSED")}
                  >
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handlePatch(g.id, "ACTIVE")}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Resume
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handlePatch(g.id, "COMPLETED")}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Complete
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => handlePatch(g.id, "ARCHIVED")}
                  title="Archive goal"
                >
                  <Archive className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
