"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Copy, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface CustomSheet {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  _count: { questions: number };
}

export function CustomSheetsPanel({
  publishedSheets,
}: {
  publishedSheets: Array<{ id: string; name: string }>;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [duplicateFrom, setDuplicateFrom] = useState("");
  const [showForm, setShowForm] = useState(false);

  const { data } = useQuery({
    queryKey: ["custom-sheets"],
    queryFn: async () => {
      const res = await fetch("/api/v1/sheets/custom");
      const json = await res.json();
      if (!res.ok || !json.success) return [];
      return json.data.sheets as CustomSheet[];
    },
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/v1/sheets/custom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim() || "My Custom Sheet",
        description: description.trim() || null,
        duplicateFromSheetId: duplicateFrom || undefined,
      }),
    });
    setName("");
    setDescription("");
    setDuplicateFrom("");
    setShowForm(false);
    queryClient.invalidateQueries({ queryKey: ["custom-sheets"] });
  }

  async function handleDelete(id: string) {
    await fetch(`/api/v1/sheets/custom/${id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["custom-sheets"] });
  }

  const customSheets = data ?? [];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            My Personal Sheets ({customSheets.length})
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Private by default. Progress syncs with canonical questions automatically.
          </p>
        </div>
        <Button type="button" size="sm" onClick={() => setShowForm((s) => !s)}>
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "Create Personal Sheet"}
        </Button>
      </div>

      {showForm && (
        <Card className="p-4">
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Personal sheet name..."
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              />
              <select
                value={duplicateFrom}
                onChange={(e) => setDuplicateFrom(e.target.value)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                <option value="">Start empty (or duplicate existing sheet)...</option>
                {publishedSheets.map((s) => (
                  <option key={s.id} value={s.id}>
                    Duplicate: {s.name}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description..."
              className="h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            />
            <div className="flex justify-end">
              <Button type="submit" size="sm">
                <Copy className="h-3.5 w-3.5" />
                Save Personal Sheet
              </Button>
            </div>
          </form>
        </Card>
      )}

      {customSheets.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {customSheets.map((cs) => (
            <Card key={cs.id} className="p-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/sheets/${cs.slug}`}
                    className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-text)]"
                  >
                    {cs.name}
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(cs.id)}
                    className="rounded p-1 text-red-500 hover:bg-red-500/10 cursor-pointer"
                    aria-label={`Delete ${cs.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {cs.description && (
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {cs.description}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between text-xs">
                <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">
                  Private · {cs._count.questions} questions
                </Badge>
                <Link
                  href={`/sheets/${cs.slug}`}
                  className="text-[var(--accent-text)] hover:underline"
                >
                  Open →
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
