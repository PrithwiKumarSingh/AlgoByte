"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command, Keyboard, Search, X } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";

const QUICK_ROUTES = [
  { label: "Dashboard Overview", href: "/dashboard" },
  { label: "Daily Planner", href: "/planner" },
  { label: "Preparation Calendar", href: "/calendar" },
  { label: "DSA Sheets", href: "/sheets" },
  { label: "Compare Sheets", href: "/compare-sheets" },
  { label: "Question Explorer", href: "/questions" },
  { label: "Random Question", href: "/random" },
  { label: "Pattern Handbook", href: "/handbook" },
  { label: "Code Templates", href: "/templates" },
  { label: "Flashcards", href: "/flashcards" },
  { label: "My Notes", href: "/notes" },
  { label: "Error Book", href: "/error-book" },
  { label: "Revision & Spaced Repetition", href: "/revision" },
  { label: "Mock Interviews", href: "/mock-interviews" },
  { label: "Analytics", href: "/analytics" },
  { label: "Study Groups", href: "/community" },
  { label: "Settings", href: "/settings" },
];

export function CommandPalette() {
  const router = useRouter();
  const { toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{
    questions: Array<{ id: string; title: string; slug: string }>;
    sheets: Array<{ id: string; name: string; slug: string }>;
    templates: Array<{ id: string; title: string }>;
  } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
        setShowShortcuts(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/v1/search?q=${encodeURIComponent(query.trim())}`);
      const json = await res.json();
      if (res.ok && json.success) {
        setResults(json.data);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, open]);

  function navigate(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden h-9 items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-hover)] sm:inline-flex cursor-pointer"
        aria-label="Open command palette"
      >
        <Search className="h-3.5 w-3.5" />
        <span>Search...</span>
        <kbd className="rounded bg-[var(--bg-tertiary)] px-1.5 py-0.5 font-mono text-[10px]">
          ⌘K
        </kbd>
      </button>

      <button
        type="button"
        onClick={() => setShowShortcuts(true)}
        className="hidden h-9 w-9 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] sm:inline-flex cursor-pointer"
        title="Keyboard shortcuts"
        aria-label="Keyboard shortcuts"
      >
        <Keyboard className="h-4 w-4" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-20 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-[var(--shadow-md)]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Command palette"
          >
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-3.5 py-2.5">
              <Command className="h-4 w-4 text-[var(--text-muted)]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search questions, sheets, templates, or jump to page..."
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-2 text-xs">
              {results && (
                <>
                  {results.questions.length > 0 && (
                    <div>
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                        Questions
                      </p>
                      {results.questions.map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => navigate(`/questions/${q.slug}`)}
                          className="block w-full rounded-md px-2.5 py-2 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          {q.title}
                        </button>
                      ))}
                    </div>
                  )}
                  {results.sheets.length > 0 && (
                    <div>
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                        Sheets
                      </p>
                      {results.sheets.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => navigate(`/sheets/${s.slug}`)}
                          className="block w-full rounded-md px-2.5 py-2 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              <div>
                <p className="px-2 py-1 text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                  Navigation & Actions
                </p>
                {QUICK_ROUTES.filter((r) =>
                  r.label.toLowerCase().includes(query.toLowerCase())
                ).map((r) => (
                  <button
                    key={r.href}
                    type="button"
                    onClick={() => navigate(r.href)}
                    className="block w-full rounded-md px-2.5 py-2 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    {r.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    toggleTheme();
                    setOpen(false);
                  }}
                  className="block w-full rounded-md px-2.5 py-2 text-left text-[var(--accent-text)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  Toggle Dark / Light Theme
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showShortcuts && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={() => setShowShortcuts(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Keyboard Shortcuts</h3>
              <button type="button" onClick={() => setShowShortcuts(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Command Palette</dt>
                <dd className="font-mono">Ctrl / Cmd + K</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Exit Focus Mode / Modal</dt>
                <dd className="font-mono">Esc</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Flip Flashcard</dt>
                <dd className="font-mono">Space</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Rate Flashcard</dt>
                <dd className="font-mono">1 – 4</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </>
  );
}
