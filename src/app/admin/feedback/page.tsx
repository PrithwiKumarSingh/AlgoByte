"use client";

import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface AdminFeedbackRow {
  id: string;
  category: string;
  title: string;
  description: string;
  status: string;
  createdAt: string;
  user: { email: string; name: string | null };
}

export default function AdminFeedbackPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-feedback"],
    queryFn: async () => {
      const res = await fetch("/api/v1/feedback?scope=admin");
      const json = await res.json();
      return (json?.data?.feedback ?? []) as AdminFeedbackRow[];
    },
  });

  async function updateStatus(id: string, status: string) {
    await fetch("/api/v1/feedback", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    queryClient.invalidateQueries({ queryKey: ["admin-feedback"] });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Feedback & Broken Link Reports
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Review and resolve user-submitted bug reports and question corrections.
        </p>
      </div>

      <div className="space-y-3">
        {(data ?? []).map((item) => (
          <Card key={item.id} className="p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-semibold text-[var(--text-primary)]">
                  {item.title}
                </span>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {item.category} · {item.user.email} · {item.createdAt.slice(0, 10)}
                </p>
              </div>
              <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-primary)]">
                {item.status}
              </Badge>
            </div>
            <p className="text-[var(--text-secondary)]">{item.description}</p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => updateStatus(item.id, "IN_REVIEW")}
              >
                In Review
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => updateStatus(item.id, "RESOLVED")}
              >
                Mark Resolved
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => updateStatus(item.id, "ARCHIVED")}
              >
                Archive
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
