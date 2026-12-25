"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";

export function TaxonomyManager({
  kind,
  title,
  items,
}: {
  kind: "pattern" | "topic" | "company";
  title: string;
  items: Array<{ id: string; name: string; slug: string; questionCount: number }>;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await fetch("/api/v1/admin/taxonomy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          name: name.trim(),
          description: description.trim() || null,
        }),
      });
      setName("");
      setDescription("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    try {
      await fetch(`/api/v1/admin/taxonomy?kind=${kind}&id=${id}`, {
        method: "DELETE",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <form onSubmit={handleAdd} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={`Add ${title.toLowerCase()} name...`}
            className="h-9 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-sm"
          />
          {kind !== "company" && (
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
              className="h-9 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-sm"
            />
          )}
          <Button type="submit" disabled={busy || !name.trim()}>
            <Plus className="h-4 w-4" />
            Add {title}
          </Button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)]">
            <tr>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Slug</th>
              <th className="px-4 py-2.5">Questions</th>
              <th className="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-[var(--bg-hover)]">
                <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                  {item.name}
                </td>
                <td className="px-4 py-2.5 font-mono text-[var(--text-muted)]">
                  {item.slug}
                </td>
                <td className="px-4 py-2.5 font-mono">{item.questionCount}</td>
                <td className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(item.id)}
                    className="rounded p-1 text-red-500 hover:bg-red-500/10 cursor-pointer"
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
