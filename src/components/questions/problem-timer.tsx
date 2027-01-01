"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Pause, Play, RotateCcw, Square } from "lucide-react";
import { Button } from "@/components/ui/primitives";

function formatDuration(totalSec: number) {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ProblemTimer({ questionId }: { questionId: string }) {
  const queryClient = useQueryClient();
  const [displaySec, setDisplaySec] = useState(0);
  const [editing, setEditing] = useState(false);
  const [manualMinutes, setManualMinutes] = useState(0);

  const { data } = useQuery({
    queryKey: ["timer", questionId],
    queryFn: async () => {
      const res = await fetch(`/api/v1/timer?questionId=${questionId}`);
      const json = await res.json();
      if (!res.ok || !json.success) return null;
      return json.data.timer as {
        accumulatedSeconds: number;
        isRunning: boolean;
        lastResumedAt: string | null;
        totalSeconds: number;
      } | null;
    },
  });

  useEffect(() => {
    if (!data) {
      setDisplaySec(0);
      return;
    }
    setDisplaySec(data.totalSeconds);
    if (!data.isRunning || !data.lastResumedAt) return;

    const resumedMs = new Date(data.lastResumedAt).getTime();
    const tick = () => {
      const delta = Math.max(0, Math.floor((Date.now() - resumedMs) / 1000));
      setDisplaySec(data.accumulatedSeconds + delta);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [data]);

  // Pause active timer automatically if user switches away from tab so inactive time isn't counted as active solving
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && data?.isRunning) {
        sendAction("PAUSE");
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  });

  async function sendAction(
    action: "START" | "PAUSE" | "RESUME" | "STOP" | "RESET" | "CORRECT",
    correctedSeconds?: number
  ) {
    await fetch("/api/v1/timer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId, action, correctedSeconds }),
    });
    queryClient.invalidateQueries({ queryKey: ["timer", questionId] });
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1">
      <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendAction("CORRECT", Math.max(0, Math.round(manualMinutes * 60)));
            setEditing(false);
          }}
          className="inline-flex items-center gap-1"
        >
          <input
            type="number"
            min={0}
            max={600}
            value={manualMinutes}
            onChange={(e) => setManualMinutes(Number(e.target.value))}
            className="h-6 w-14 rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-1.5 font-mono text-xs"
          />
          <span className="text-[11px] text-[var(--text-muted)]">m</span>
          <Button type="submit" size="sm" className="h-6 px-2 text-[11px]">
            Set
          </Button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => {
            setManualMinutes(Math.round(displaySec / 60));
            setEditing(true);
          }}
          title="Click to adjust recorded duration"
          className="font-mono text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
        >
          {formatDuration(displaySec)}
        </button>
      )}

      {data?.isRunning ? (
        <button
          type="button"
          onClick={() => sendAction("PAUSE")}
          title="Pause timer"
          aria-label="Pause timer"
          className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        >
          <Pause className="h-3.5 w-3.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => sendAction(displaySec > 0 ? "RESUME" : "START")}
          title={displaySec > 0 ? "Resume timer" : "Start timer"}
          aria-label="Start or resume timer"
          className="rounded p-1 text-emerald-500 hover:bg-[var(--bg-hover)] cursor-pointer"
        >
          <Play className="h-3.5 w-3.5" />
        </button>
      )}

      {displaySec > 0 && (
        <>
          <button
            type="button"
            onClick={() => sendAction("STOP")}
            title="Stop timer"
            aria-label="Stop timer"
            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <Square className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => sendAction("RESET")}
            title="Reset timer"
            aria-label="Reset timer"
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </>
      )}
    </div>
  );
}
