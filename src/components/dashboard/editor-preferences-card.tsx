"use client";

import React, { useEffect, useState } from "react";
import { PROGRAMMING_LANGUAGES } from "@/lib/constants/dsa";
import { Button, Card } from "@/components/ui/primitives";
import type { ProgrammingLanguage } from "@prisma/client";

export function EditorPreferencesCard() {
  const [defaultLanguage, setDefaultLanguage] =
    useState<ProgrammingLanguage>("PYTHON");
  const [editorFontSize, setEditorFontSize] = useState(13);
  const [editorTabSize, setEditorTabSize] = useState(2);
  const [editorWordWrap, setEditorWordWrap] = useState(true);
  const [editorMinimap, setEditorMinimap] = useState(false);
  const [timezone, setTimezone] = useState("UTC");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/v1/preferences")
      .then((r) => r.json())
      .then((json) => {
        const p = json?.data?.preferences;
        if (p) {
          setDefaultLanguage(p.defaultLanguage ?? "PYTHON");
          setEditorFontSize(p.editorFontSize ?? 13);
          setEditorTabSize(p.editorTabSize ?? 2);
          setEditorWordWrap(p.editorWordWrap ?? true);
          setEditorMinimap(p.editorMinimap ?? false);
          setTimezone(
            p.timezone ??
              (Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC")
          );
        }
      })
      .catch(() => {});
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/v1/preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        defaultLanguage,
        editorFontSize,
        editorTabSize,
        editorWordWrap,
        editorMinimap,
        timezone,
      }),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <Card className="p-5 md:col-span-2">
      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Workspace & Editor Preferences
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Customize default language, Monaco font/tab settings, and your local timezone.
            </p>
          </div>
          <Button type="submit" size="sm">
            {saved ? "Saved!" : "Save Preferences"}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
              Default Language
            </label>
            <select
              value={defaultLanguage}
              onChange={(e) =>
                setDefaultLanguage(e.target.value as ProgrammingLanguage)
              }
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
            >
              {Object.entries(PROGRAMMING_LANGUAGES).map(([k, m]) => (
                <option key={k} value={k}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
              Font Size (px)
            </label>
            <input
              type="number"
              min={10}
              max={24}
              value={editorFontSize}
              onChange={(e) => setEditorFontSize(Number(e.target.value))}
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
              Tab Size
            </label>
            <select
              value={editorTabSize}
              onChange={(e) => setEditorTabSize(Number(e.target.value))}
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
            >
              <option value={2}>2 spaces</option>
              <option value={4}>4 spaces</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
              Timezone
            </label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-5 text-xs">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={editorWordWrap}
              onChange={(e) => setEditorWordWrap(e.target.checked)}
            />
            Word wrap
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={editorMinimap}
              onChange={(e) => setEditorMinimap(e.target.checked)}
            />
            Show minimap
          </label>
        </div>
      </form>
    </Card>
  );
}
