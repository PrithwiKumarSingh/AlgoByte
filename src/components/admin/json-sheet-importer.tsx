"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Code,
  Eye,
  Rocket,
  Save,
  Sparkles,
} from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { DIFFICULTY_META } from "@/lib/constants/dsa";
import type { Difficulty } from "@prisma/client";

const SAMPLE_JSON = JSON.stringify(
  [
    {
      title: "Two Sum",
      description: null,
      difficulty: "EASY",
      problemUrl: "https://leetcode.com/problems/two-sum/",
      topics: ["Arrays"],
      patterns: ["Hashing"],
      companies: ["Google", "Amazon"],
      position: 1,
    },
    {
      title: "Container With Most Water",
      description: null,
      difficulty: "MEDIUM",
      problemUrl: "https://leetcode.com/problems/container-with-most-water/",
      topics: ["Arrays"],
      patterns: ["Two Pointers"],
      companies: ["Meta"],
      position: 2,
    },
  ],
  null,
  2
);

interface RowError {
  rowIndex: number;
  field: string;
  message: string;
}

interface PreviewQuestion {
  title: string;
  difficulty: Difficulty;
  problemUrl: string | null;
  topics: string[];
  patterns: string[];
  companies: string[];
  position: number;
  duplicate?: {
    matchType: string;
    existingTitle: string | null;
    needsManualReview: boolean;
  };
}

export function JsonSheetImporter() {
  const router = useRouter();
  const [sheetName, setSheetName] = useState("");
  const [sheetDescription, setSheetDescription] = useState("");
  const [jsonText, setJsonText] = useState(SAMPLE_JSON);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [rowErrors, setRowErrors] = useState<RowError[]>([]);
  const [previewRows, setPreviewRows] = useState<PreviewQuestion[] | null>(null);

  /**
   * Accepts either:
   * 1. A direct JSON array of question objects: [ { title, ... }, ... ]
   * 2. A full { sheet: { name, description }, questions: [...] } object
   */
  function buildPayloadFromInputs() {
    const parsed: unknown = JSON.parse(jsonText);

    if (Array.isArray(parsed)) {
      return {
        sheet: {
          name: sheetName.trim(),
          description: sheetDescription.trim() || null,
        },
        questions: parsed,
      };
    }

    if (typeof parsed === "object" && parsed !== null) {
      const obj = parsed as Record<string, unknown>;
      const existingSheet =
        typeof obj.sheet === "object" && obj.sheet !== null
          ? (obj.sheet as Record<string, unknown>)
          : {};

      return {
        ...obj,
        sheet: {
          name: sheetName.trim() || String(existingSheet.name ?? ""),
          description:
            sheetDescription.trim() ||
            (typeof existingSheet.description === "string"
              ? existingSheet.description
              : null),
        },
      };
    }

    throw new Error("JSON must be an array of question objects or a { sheet, questions } object.");
  }

  function handleFormatJson() {
    try {
      const parsed = JSON.parse(jsonText);
      setJsonText(JSON.stringify(parsed, null, 2));
      setStatusMessage({ type: "success", text: "JSON formatted cleanly." });
      setRowErrors([]);
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? `Invalid JSON syntax: ${err.message}` : "Invalid JSON",
      });
    }
  }

  async function runAction(
    action: "validate" | "preview" | "import",
    publishSheet = false
  ) {
    setBusy(true);
    setStatusMessage(null);
    setRowErrors([]);

    try {
      const payload = buildPayloadFromInputs();
      const res = await fetch("/api/v1/admin/imports/json", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, publishSheet, payload }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Import request failed");
      }

      if (!json.data.valid) {
        setRowErrors(json.data.errors ?? []);
        setStatusMessage({
          type: "error",
          text: `Validation failed with ${json.data.errors?.length ?? 0} error(s).`,
        });
        return;
      }

      if (action === "validate") {
        setStatusMessage({
          type: "success",
          text: `Valid JSON schema (${json.data.questionCount} questions ready).`,
        });
      } else if (action === "preview") {
        setPreviewRows(json.data.questions ?? []);
        setStatusMessage({
          type: "success",
          text: `Preview generated for ${json.data.questions?.length ?? 0} questions.`,
        });
      } else if (action === "import") {
        const rep = json.data.report;
        setStatusMessage({
          type: "success",
          text: `Imported ${rep.totalRows} questions (${rep.createdQuestions} new, ${rep.linkedExistingQuestions} linked). ${
            publishSheet ? "Sheet published and live for users!" : "Saved as draft."
          }`,
        });
        router.refresh();
      }
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to process JSON",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="sheet-name"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Sheet Name *
            </label>
            <input
              id="sheet-name"
              type="text"
              value={sheetName}
              onChange={(e) => setSheetName(e.target.value)}
              placeholder="e.g. Striver A2Z DSA Sheet"
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="sheet-desc"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Sheet Description
            </label>
            <textarea
              id="sheet-desc"
              rows={2}
              value={sheetDescription}
              onChange={(e) => setSheetDescription(e.target.value)}
              placeholder="Optional roadmap description..."
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="json-editor"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Questions JSON Array (or {"{ sheet, questions }"} object)
            </label>
            <button
              type="button"
              onClick={handleFormatJson}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Format JSON
            </button>
          </div>
          <textarea
            id="json-editor"
            rows={16}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            spellCheck={false}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5 font-mono text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        {statusMessage && (
          <div
            className={`flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-xs ${
              statusMessage.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
            }`}
          >
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {rowErrors.length > 0 && (
          <div className="rounded-md border border-red-500/30 bg-red-500/5 p-3">
            <p className="mb-2 text-xs font-semibold text-red-600 dark:text-red-400">
              Row-level Validation Errors
            </p>
            <ul className="space-y-1 text-xs text-red-600 dark:text-red-300">
              {rowErrors.map((err, idx) => (
                <li key={idx}>
                  {err.rowIndex >= 0 ? `Row #${err.rowIndex + 1}` : "Sheet"} [{err.field}]:{" "}
                  {err.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => runAction("validate")}
          >
            <Code className="h-4 w-4" />
            Validate JSON
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={handleFormatJson}
          >
            Format JSON
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => runAction("preview")}
          >
            <Eye className="h-4 w-4" />
            Preview Questions
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => runAction("import", false)}
          >
            <Save className="h-4 w-4" />
            Import Questions (Draft)
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={busy}
            onClick={() => runAction("import", true)}
          >
            <Rocket className="h-4 w-4" />
            Publish Sheet
          </Button>
        </div>
      </Card>

      {previewRows && (
        <Card className="overflow-hidden">
          <div className="border-b border-[var(--border-subtle)] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Import Preview ({previewRows.length} Questions)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-4 py-2.5">Title</th>
                  <th className="px-4 py-2.5">Difficulty</th>
                  <th className="px-4 py-2.5">Topics / Patterns</th>
                  <th className="px-4 py-2.5">Duplicate Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {previewRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[var(--bg-hover)]">
                    <td className="px-4 py-2.5 font-mono text-[var(--text-muted)]">
                      {row.position}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                      {row.title}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge className={DIFFICULTY_META[row.difficulty].badgeClass}>
                        {DIFFICULTY_META[row.difficulty].label}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                      {[...row.topics, ...row.patterns].join(", ") || "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      {row.duplicate?.matchType !== "NONE" ? (
                        <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-300">
                          Links existing ({row.duplicate?.matchType})
                        </Badge>
                      ) : (
                        <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                          New canonical
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
