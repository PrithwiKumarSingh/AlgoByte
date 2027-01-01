"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, Trash2 } from "lucide-react";

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await fetch("/api/v1/notifications");
      const json = await res.json();
      if (!res.ok || !json.success) return { notifications: [], unreadCount: 0 };
      return json.data as {
        notifications: NotificationRow[];
        unreadCount: number;
      };
    },
  });

  async function markAllRead() {
    await fetch("/api/v1/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  }

  async function deleteOne(id: string) {
    await fetch(`/api/v1/notifications?id=${id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  }

  const unread = data?.unreadCount ?? 0;
  const items = data?.notifications ?? [];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-[var(--shadow-md)] z-50">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2.5">
            <span className="text-xs font-semibold">Notifications</span>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-text)] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-72 divide-y divide-[var(--border-subtle)] overflow-y-auto">
            {items.length === 0 ? (
              <p className="p-4 text-center text-xs text-[var(--text-muted)]">
                No notifications yet.
              </p>
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-2 p-3 text-xs ${
                    n.isRead ? "opacity-75" : "bg-[var(--accent-soft)]/30"
                  }`}
                >
                  <div className="space-y-0.5">
                    {n.linkUrl ? (
                      <Link
                        href={n.linkUrl}
                        onClick={() => setOpen(false)}
                        className="font-semibold hover:underline"
                      >
                        {n.title}
                      </Link>
                    ) : (
                      <p className="font-semibold">{n.title}</p>
                    )}
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {n.message}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteOne(n.id)}
                    className="rounded p-1 text-[var(--text-muted)] hover:text-red-500 cursor-pointer"
                    aria-label="Delete notification"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
