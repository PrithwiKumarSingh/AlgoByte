"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface CalendarTask {
  id: string;
  title: string;
  taskType: string;
  scheduledDate: string;
  status: string;
  question: { slug: string } | null;
}

export function PreparationCalendarClient() {
  const queryClient = useQueryClient();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  });
  const [selectedDay, setSelectedDay] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [viewMode, setViewMode] = useState<"month" | "agenda">("month");

  const { data } = useQuery({
    queryKey: ["planner"],
    queryFn: async () => {
      const res = await fetch("/api/v1/planner");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error("Failed");
      return json.data as { allTasks: CalendarTask[] };
    },
  });

  const tasksByDay = useMemo(() => {
    const map = new Map<string, CalendarTask[]>();
    for (const t of data?.allTasks ?? []) {
      const key = t.scheduledDate.slice(0, 10);
      const list = map.get(key) ?? [];
      list.push(t);
      map.set(key, list);
    }
    return map;
  }, [data]);

  const year = cursor.getUTCFullYear();
  const month = cursor.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const firstWeekday = cursor.getUTCDay();

  const calendarCells: Array<{ dateStr: string; dayNum: number } | null> = [];
  for (let i = 0; i < firstWeekday; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(Date.UTC(year, month, d));
    calendarCells.push({ dateStr: dt.toISOString().slice(0, 10), dayNum: d });
  }

  async function rescheduleTask(taskId: string, newDateStr: string) {
    await fetch(`/api/v1/planner/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheduledDate: new Date(`${newDateStr}T09:00:00Z`).toISOString(),
        status: "RESCHEDULED",
      }),
    });
    queryClient.invalidateQueries({ queryKey: ["planner"] });
  }

  const selectedTasks = tasksByDay.get(selectedDay) ?? [];

  return (
    <div className="space-y-6">
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setCursor(new Date(Date.UTC(year, month - 1, 1)))
            }
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-36 text-center text-sm font-semibold text-[var(--text-primary)]">
            {cursor.toLocaleString("en-US", {
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            })}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setCursor(new Date(Date.UTC(year, month + 1, 1)))
            }
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              const now = new Date();
              setCursor(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)));
              setSelectedDay(now.toISOString().slice(0, 10));
            }}
          >
            Today
          </Button>
        </div>

        <div className="flex gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={viewMode === "month" ? "primary" : "outline"}
            onClick={() => setViewMode("month")}
          >
            Monthly
          </Button>
          <Button
            type="button"
            size="sm"
            variant={viewMode === "agenda" ? "primary" : "outline"}
            onClick={() => setViewMode("agenda")}
          >
            Agenda
          </Button>
        </div>
      </Card>

      {viewMode === "month" && (
        <Card className="p-4">
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[var(--text-muted)] pb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-16" />;
              const count = tasksByDay.get(cell.dateStr)?.length ?? 0;
              const isSelected = cell.dateStr === selectedDay;
              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDay(cell.dateStr)}
                  className={`flex h-16 flex-col items-start justify-between rounded-md border p-2 text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
                      : "border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  <span className="font-mono font-medium">{cell.dayNum}</span>
                  {count > 0 && (
                    <Badge className="bg-[var(--accent-primary)] text-white text-[10px]">
                      {count} task{count > 1 ? "s" : ""}
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>
        </Card>
      )}

      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Agenda for {selectedDay} ({selectedTasks.length})
        </h2>
        {selectedTasks.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            No tasks scheduled for this date.
          </p>
        ) : (
          <div className="space-y-2">
            {selectedTasks.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] p-3 text-xs"
              >
                <div className="flex items-center gap-2">
                  {t.question ? (
                    <Link
                      href={`/questions/${t.question.slug}`}
                      className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-text)]"
                    >
                      {t.title}
                    </Link>
                  ) : (
                    <span className="font-medium">{t.title}</span>
                  )}
                  <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">
                    {t.status}
                  </Badge>
                </div>

                <input
                  type="date"
                  aria-label={`Reschedule ${t.title}`}
                  defaultValue={t.scheduledDate.slice(0, 10)}
                  onChange={(e) => {
                    if (e.target.value) rescheduleTask(t.id, e.target.value);
                  }}
                  className="h-8 rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 text-xs"
                />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
