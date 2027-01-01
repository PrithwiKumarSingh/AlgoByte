"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { GitCompare, History, RotateCcw } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { PROGRAMMING_LANGUAGES } from "@/lib/constants/dsa";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import type { SavedSolutionItem } from "@/components/editors/monaco-solution-editor";

const MonacoDiffEditor = dynamic(
  () => import("@monaco-editor/react").then((m) => m.DiffEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-72 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
        Loading diff viewer...
      </div>
    ),
  }
);

interface RevisionRow {
  id: string;
  title: string;
  language: keyof typeof PROGRAMMING_LANGUAGES;
  code: string;
  timeComplexity: string | null;
  spaceComplexity: string | null;
  checkpointName: string | null;
  isCheckpoint: boolean;
  createdAt: string;
}

export function SolutionDiffViewer({
  solutions,
}: {
  solutions: SavedSolutionItem[];
}) {
  const { resolvedTheme } = useTheme();
  const queryClient = useQueryClient();
  const [leftId, setLeftId] = useState(solutions[0]?.id ?? "");
  const [rightId, setRightId] = useState(
    solutions[1]?.id ?? solutions[0]?.id ?? ""
  );
  const [checkpointName, setCheckpointName] = useState("");
  const [busy, setBusy] = useState(false);

  const leftSol = solutions.find((s) => s.id === leftId) ?? solutions[0];
  const rightSol = solutions.find((s) => s.id === rightId) ?? solutions[0];

  const { data: revisions } = useQuery({
    queryKey: ["solution-revisions", leftSol?.id],
    enabled: Boolean(leftSol?.id),
    queryFn: async () => {
      const res = await fetch(`/api/v1/solutions/${leftSol!.id}/revisions`);
      const json = await res.json();
      if (!res.ok || !json.success) return [];
      return json.data.revisions as RevisionRow[];
    },
  });

  async function createCheckpoint() {
    if (!leftSol || !checkpointName.trim()) return;
    setBusy(true);
    try {
      await fetch(`/api/v1/solutions/${leftSol.id}/revisions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CHECKPOINT",
          checkpointName: checkpointName.trim(),
        }),
      });
      setCheckpointName("");
      queryClient.invalidateQueries({
        queryKey: ["solution-revisions", leftSol.id],
      });
    } finally {
      setBusy(false);
    }
  }

  async function restoreRevision(revisionId: string) {
    if (!leftSol) return;
    setBusy(true);
    try {
      await fetch(`/api/v1/solutions/${leftSol.id}/revisions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "RESTORE", revisionId }),
      });
      queryClient.invalidateQueries({
        queryKey: ["solution-revisions", leftSol.id],
      });
      window.location.reload();
    } finally {
      setBusy(false);
    }
  }

  if (solutions.length === 0) {
    return (
      <EmptyState
        icon={<GitCompare className="h-5 w-5" />}
        title="No saved solutions to compare"
        description="Save at least one approach in Code & Notes to compare versions or approaches side-by-side."
      />
    );
  }

  return (
    <div className="space-y-5">
      <Card className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={leftSol?.id ?? ""}
              onChange={(e) => setLeftId(e.target.value)}
              className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
            >
              {solutions.map((s) => (
                <option key={s.id} value={s.id}>
                  Left: {s.title} ({PROGRAMMING_LANGUAGES[s.language].label})
                </option>
              ))}
            </select>
            <span className="text-[var(--text-muted)]">vs</span>
            <select
              value={rightSol?.id ?? ""}
              onChange={(e) => setRightId(e.target.value)}
              className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
            >
              {solutions.map((s) => (
                <option key={s.id} value={s.id}>
                  Right: {s.title} ({PROGRAMMING_LANGUAGES[s.language].label})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
            {leftSol?.timeComplexity && (
              <span className="font-mono">L: {leftSol.timeComplexity}</span>
            )}
            {rightSol?.timeComplexity && (
              <span className="font-mono">R: {rightSol.timeComplexity}</span>
            )}
          </div>
        </div>

        {leftSol && rightSol && (
          <div className="h-80 overflow-hidden rounded-md border border-[var(--border-subtle)]">
            <MonacoDiffEditor
              height="320px"
              language={PROGRAMMING_LANGUAGES[rightSol.language].monacoId}
              theme={resolvedTheme === "dark" ? "vs-dark" : "light"}
              original={leftSol.code}
              modified={rightSol.code}
              options={{
                readOnly: true,
                minimap: { enabled: false },
                renderSideBySide: true,
                fontSize: 12,
              }}
            />
          </div>
        )}
      </Card>

      {leftSol && (
        <Card className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <History className="h-4 w-4 text-[var(--accent-primary)]" />
              Version History — {leftSol.title}
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={checkpointName}
                onChange={(e) => setCheckpointName(e.target.value)}
                placeholder="Checkpoint name..."
                className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy || !checkpointName.trim()}
                onClick={createCheckpoint}
              >
                Save Checkpoint
              </Button>
            </div>
          </div>

          <div className="divide-y divide-[var(--border-subtle)]">
            {(revisions ?? []).map((rev) => (
              <div
                key={rev.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[var(--text-muted)]">
                    {rev.createdAt.slice(0, 16).replace("T", " ")}
                  </span>
                  <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-primary)]">
                    {PROGRAMMING_LANGUAGES[rev.language].label}
                  </Badge>
                  {rev.checkpointName && (
                    <Badge className="bg-[var(--accent-soft)] text-[var(--accent-text)]">
                      {rev.checkpointName}
                    </Badge>
                  )}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => restoreRevision(rev.id)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
