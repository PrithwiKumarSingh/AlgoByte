"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Copy, Plus, Save, Trash2 } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { PROGRAMMING_LANGUAGES } from "@/lib/constants/dsa";
import { Button, Card } from "@/components/ui/primitives";
import type { ProgrammingLanguage } from "@prisma/client";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[380px] items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
      Loading code editor...
    </div>
  ),
});

export interface SavedSolutionItem {
  id: string;
  title: string;
  language: ProgrammingLanguage;
  code: string;
  timeComplexity: string | null;
  spaceComplexity: string | null;
  explanation: string | null;
  isPrimary: boolean;
}

type SaveState = "idle" | "saving" | "saved" | "error";

export function MonacoSolutionEditor({
  questionId,
  initialSolutions,
}: {
  questionId: string;
  initialSolutions: SavedSolutionItem[];
}) {
  const { resolvedTheme } = useTheme();
  const [solutions, setSolutions] = useState<SavedSolutionItem[]>(initialSolutions);
  const [activeId, setActiveId] = useState<string | null>(
    initialSolutions[0]?.id ?? null
  );

  const activeSolution = solutions.find((s) => s.id === activeId) ?? null;

  const [title, setTitle] = useState(activeSolution?.title ?? "Optimal Approach");
  const [language, setLanguage] = useState<ProgrammingLanguage>(
    activeSolution?.language ?? "PYTHON"
  );
  const [code, setCode] = useState(
    activeSolution?.code ?? PROGRAMMING_LANGUAGES.PYTHON.starterCode
  );
  const [timeComplexity, setTimeComplexity] = useState(
    activeSolution?.timeComplexity ?? ""
  );
  const [spaceComplexity, setSpaceComplexity] = useState(
    activeSolution?.spaceComplexity ?? ""
  );
  const [explanation, setExplanation] = useState(activeSolution?.explanation ?? "");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [copied, setCopied] = useState(false);

  const saveSeqRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const syncFromSolution = useCallback((sol: SavedSolutionItem | null) => {
    if (!sol) {
      setTitle("Optimal Approach");
      setLanguage("PYTHON");
      setCode(PROGRAMMING_LANGUAGES.PYTHON.starterCode);
      setTimeComplexity("");
      setSpaceComplexity("");
      setExplanation("");
      return;
    }
    setTitle(sol.title);
    setLanguage(sol.language);
    setCode(sol.code);
    setTimeComplexity(sol.timeComplexity ?? "");
    setSpaceComplexity(sol.spaceComplexity ?? "");
    setExplanation(sol.explanation ?? "");
  }, []);

  const persistSolution = useCallback(
    async (payload: {
      id?: string;
      title: string;
      language: ProgrammingLanguage;
      code: string;
      timeComplexity: string;
      spaceComplexity: string;
      explanation: string;
    }) => {
      const seq = ++saveSeqRef.current;
      setSaveState("saving");

      try {
        const res = await fetch("/api/v1/solutions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: payload.id,
            questionId,
            title: payload.title.trim() || "Approach",
            language: payload.language,
            code: payload.code,
            timeComplexity: payload.timeComplexity.trim() || null,
            spaceComplexity: payload.spaceComplexity.trim() || null,
            explanation: payload.explanation.trim() || null,
          }),
        });

        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error?.message || "Save failed");
        }

        if (seq !== saveSeqRef.current) return;

        const saved = json.data.solution as SavedSolutionItem;
        setSolutions((prev) => {
          const exists = prev.some((s) => s.id === saved.id);
          return exists
            ? prev.map((s) => (s.id === saved.id ? saved : s))
            : [saved, ...prev];
        });
        setActiveId(saved.id);
        setSaveState("saved");
      } catch {
        if (seq === saveSeqRef.current) {
          setSaveState("error");
        }
      }
    },
    [questionId]
  );

  // Debounced auto-save (~1000ms) whenever active solution fields change
  const scheduleAutoSave = useCallback(
    (next: {
      id?: string;
      title: string;
      language: ProgrammingLanguage;
      code: string;
      timeComplexity: string;
      spaceComplexity: string;
      explanation: string;
    }) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        persistSolution(next);
      }, 1000);
    },
    [persistSolution]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function handleSelectTab(sol: SavedSolutionItem) {
    if (timerRef.current) clearTimeout(timerRef.current);
    setActiveId(sol.id);
    syncFromSolution(sol);
    setSaveState("idle");
  }

  function handleNewApproach() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setActiveId(null);
    setTitle(`Approach ${solutions.length + 1}`);
    setLanguage("PYTHON");
    setCode(PROGRAMMING_LANGUAGES.PYTHON.starterCode);
    setTimeComplexity("");
    setSpaceComplexity("");
    setExplanation("");
    setSaveState("idle");
  }

  async function handleDeleteActive() {
    if (!activeId) return;
    await fetch(`/api/v1/solutions/${activeId}`, { method: "DELETE" });
    const remaining = solutions.filter((s) => s.id !== activeId);
    setSolutions(remaining);
    const next = remaining[0] ?? null;
    setActiveId(next?.id ?? null);
    syncFromSolution(next);
    setSaveState("idle");
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Card className="flex flex-col overflow-hidden">
      {/* Approach Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {solutions.map((sol) => (
            <button
              key={sol.id}
              type="button"
              onClick={() => handleSelectTab(sol)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                sol.id === activeId
                  ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              }`}
            >
              {sol.title}
            </button>
          ))}
          <button
            type="button"
            onClick={handleNewApproach}
            className="inline-flex items-center gap-1 rounded-md border border-dashed border-[var(--border-strong)] px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Approach
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {saveState === "saving" && (
            <span className="text-[var(--text-muted)]">Saving…</span>
          )}
          {saveState === "saved" && (
            <span className="text-emerald-600 dark:text-emerald-400">Saved</span>
          )}
          {saveState === "error" && (
            <button
              type="button"
              onClick={() =>
                persistSolution({
                  id: activeId ?? undefined,
                  title,
                  language,
                  code,
                  timeComplexity,
                  spaceComplexity,
                  explanation,
                })
              }
              className="text-red-500 underline cursor-pointer"
            >
              Save Failed — Retry
            </button>
          )}
        </div>
      </div>

      {/* Metadata Controls */}
      <div className="grid grid-cols-1 gap-2.5 border-b border-[var(--border-subtle)] p-3 sm:grid-cols-4">
        <input
          type="text"
          value={title}
          onChange={(e) => {
            const val = e.target.value;
            setTitle(val);
            scheduleAutoSave({
              id: activeId ?? undefined,
              title: val,
              language,
              code,
              timeComplexity,
              spaceComplexity,
              explanation,
            });
          }}
          placeholder="Approach title"
          className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
        />

        <select
          value={language}
          onChange={(e) => {
            const nextLang = e.target.value as ProgrammingLanguage;
            setLanguage(nextLang);
            scheduleAutoSave({
              id: activeId ?? undefined,
              title,
              language: nextLang,
              code,
              timeComplexity,
              spaceComplexity,
              explanation,
            });
          }}
          className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 text-xs"
        >
          {Object.entries(PROGRAMMING_LANGUAGES).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={timeComplexity}
          onChange={(e) => {
            const val = e.target.value;
            setTimeComplexity(val);
            scheduleAutoSave({
              id: activeId ?? undefined,
              title,
              language,
              code,
              timeComplexity: val,
              spaceComplexity,
              explanation,
            });
          }}
          placeholder="Time e.g. O(n)"
          className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 font-mono text-xs"
        />

        <input
          type="text"
          value={spaceComplexity}
          onChange={(e) => {
            const val = e.target.value;
            setSpaceComplexity(val);
            scheduleAutoSave({
              id: activeId ?? undefined,
              title,
              language,
              code,
              timeComplexity,
              spaceComplexity: val,
              explanation,
            });
          }}
          placeholder="Space e.g. O(1)"
          className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 font-mono text-xs"
        />
      </div>

      {/* Monaco Editor (Strictly Storage Only - No Run Button) */}
      <div className="h-[380px] w-full">
        <MonacoEditor
          height="380px"
          language={PROGRAMMING_LANGUAGES[language].monacoId}
          theme={resolvedTheme === "dark" ? "vs-dark" : "light"}
          value={code}
          onChange={(val) => {
            const nextCode = val ?? "";
            setCode(nextCode);
            scheduleAutoSave({
              id: activeId ?? undefined,
              title,
              language,
              code: nextCode,
              timeComplexity,
              spaceComplexity,
              explanation,
            });
          }}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: "on",
          }}
        />
      </div>

      {/* Explanation & Action Footer */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 space-y-2.5">
        <textarea
          rows={2}
          value={explanation}
          onChange={(e) => {
            const val = e.target.value;
            setExplanation(val);
            scheduleAutoSave({
              id: activeId ?? undefined,
              title,
              language,
              code,
              timeComplexity,
              spaceComplexity,
              explanation: val,
            });
          }}
          placeholder="Short approach summary or key takeaway..."
          className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() =>
                persistSolution({
                  id: activeId ?? undefined,
                  title,
                  language,
                  code,
                  timeComplexity,
                  spaceComplexity,
                  explanation,
                })
              }
            >
              <Save className="h-3.5 w-3.5" />
              Save Solution
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Code
                </>
              )}
            </Button>
          </div>

          {activeId && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleDeleteActive}
              className="text-red-500 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
