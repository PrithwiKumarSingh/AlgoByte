"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, FlaskConical, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";

interface TestCaseItem {
  id: string;
  title: string;
  input: string;
  expectedOutput: string;
  explanation: string | null;
  edgeCaseCategory: string;
}

const EDGE_CATEGORIES = [
  "Empty array / input",
  "Single element",
  "Duplicate values",
  "Negative numbers",
  "Integer overflow",
  "Maximum constraints",
  "Other",
];

export function TestCasesPanel({ questionId }: { questionId: string }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [input, setInput] = useState("");
  const [expectedOutput, setExpectedOutput] = useState("");
  const [explanation, setExplanation] = useState("");
  const [category, setCategory] = useState(EDGE_CATEGORIES[0]!);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["test-cases", questionId],
    queryFn: async () => {
      const res = await fetch(`/api/v1/test-cases?questionId=${questionId}`);
      const json = await res.json();
      if (!res.ok || !json.success) return [];
      return json.data.testCases as TestCaseItem[];
    },
  });

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/v1/test-cases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId,
        title,
        input,
        expectedOutput,
        explanation: explanation.trim() || null,
        edgeCaseCategory: category,
      }),
    });
    setTitle("");
    setInput("");
    setExpectedOutput("");
    setExplanation("");
    setShowForm(false);
    queryClient.invalidateQueries({ queryKey: ["test-cases", questionId] });
  }

  async function handleDelete(id: string) {
    await fetch(`/api/v1/test-cases/${id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["test-cases", questionId] });
  }

  async function handleCopy(tc: TestCaseItem) {
    await navigator.clipboard.writeText(
      `Input:\n${tc.input}\n\nExpected:\n${tc.expectedOutput}`
    );
    setCopiedId(tc.id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  const cases = data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--text-muted)]">
          Reference test cases only (never executed on server).
        </p>
        <Button type="button" size="sm" onClick={() => setShowForm((s) => !s)}>
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "Add Test Case"}
        </Button>
      </div>

      {showForm && (
        <Card className="p-4">
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Test case title (e.g. All negative elements)"
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                {EDGE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <textarea
                rows={2}
                required
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Input (e.g. nums = [-3, -1, -7])"
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 font-mono text-xs"
              />
              <textarea
                rows={2}
                required
                value={expectedOutput}
                onChange={(e) => setExpectedOutput(e.target.value)}
                placeholder="Expected output (e.g. -1)"
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 font-mono text-xs"
              />
            </div>

            <input
              type="text"
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Optional explanation..."
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            />

            <div className="flex justify-end">
              <Button type="submit" size="sm">
                Save Test Case
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading ? (
        <Card className="p-6 text-center text-xs text-[var(--text-muted)]">
          Loading test cases...
        </Card>
      ) : cases.length === 0 ? (
        <EmptyState
          icon={<FlaskConical className="h-5 w-5" />}
          title="No test cases saved"
          description="Record edge cases like empty inputs, duplicates, or overflow bounds for quick revision."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {cases.map((tc) => (
            <Card key={tc.id} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">{tc.title}</h3>
                  <Badge className="mt-1 bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">
                    {tc.edgeCaseCategory}
                  </Badge>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => handleCopy(tc)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    aria-label="Copy test case"
                  >
                    {copiedId === tc.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(tc.id)}
                    className="rounded p-1.5 text-red-500 hover:bg-red-500/10 cursor-pointer"
                    aria-label="Delete test case"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                <div className="rounded bg-[var(--bg-secondary)] p-2">
                  <span className="text-[10px] text-[var(--text-muted)]">INPUT</span>
                  <pre className="mt-0.5 whitespace-pre-wrap">{tc.input}</pre>
                </div>
                <div className="rounded bg-[var(--bg-secondary)] p-2">
                  <span className="text-[10px] text-[var(--text-muted)]">EXPECTED</span>
                  <pre className="mt-0.5 whitespace-pre-wrap">{tc.expectedOutput}</pre>
                </div>
              </div>
              {tc.explanation && (
                <p className="text-xs text-[var(--text-secondary)]">{tc.explanation}</p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
