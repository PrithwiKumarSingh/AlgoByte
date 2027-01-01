"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquarePlus } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface FeedbackRow {
  id: string;
  category: string;
  title: string;
  description: string;
  status: string;
  adminNotes: string | null;
  createdAt: string;
}

export default function FeedbackPage() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState("BUG_REPORT");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [repro, setRepro] = useState("");
  const [busy, setBusy] = useState(false);

  const { data } = useQuery({
    queryKey: ["feedback"],
    queryFn: async () => {
      const res = await fetch("/api/v1/feedback");
      const json = await res.json();
      return (json?.data?.feedback ?? []) as FeedbackRow[];
    },
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await fetch("/api/v1/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          title,
          description,
          reproductionSteps: repro.trim() || null,
        }),
      });
      setTitle("");
      setDescription("");
      setRepro("");
      queryClient.invalidateQueries({ queryKey: ["feedback"] });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Feedback & Bug Reports
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Report broken problem links, incorrect question metadata, or request new features.
        </p>
      </div>

      <Card className="p-5">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            >
              <option value="BUG_REPORT">Bug Report</option>
              <option value="BROKEN_LINK">Broken Problem Link</option>
              <option value="INCORRECT_INFO">Incorrect Question Info</option>
              <option value="FEATURE_REQUEST">Feature Request</option>
              <option value="GENERAL">General Feedback</option>
            </select>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summary title..."
              className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs sm:col-span-2"
            />
          </div>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue or suggestion..."
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
          />
          <textarea
            rows={2}
            value={repro}
            onChange={(e) => setRepro(e.target.value)}
            placeholder="Optional steps to reproduce..."
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs"
          />
          <Button type="submit" size="sm" disabled={busy}>
            <MessageSquarePlus className="h-4 w-4" />
            Submit Report
          </Button>
        </form>
      </Card>

      <div className="space-y-3">
        {(data ?? []).map((f) => (
          <Card key={f.id} className="p-4 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">{f.title}</span>
              <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">
                {f.status}
              </Badge>
            </div>
            <p className="text-[var(--text-secondary)]">{f.description}</p>
            {f.adminNotes && (
              <p className="rounded bg-[var(--bg-secondary)] p-2 text-[var(--accent-text)]">
                Admin note: {f.adminNotes}
              </p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
