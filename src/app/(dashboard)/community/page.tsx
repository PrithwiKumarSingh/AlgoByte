"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Globe, Plus, Users } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface StudyGroupRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  myRole: string;
  inviteToken: string | null;
  memberCount: number;
  challenges: Array<{ id: string; title: string; targetCount: number }>;
}

export default function CommunityPage() {
  const queryClient = useQueryClient();
  const [groupName, setGroupName] = useState("");
  const [inviteToken, setInviteToken] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [handle, setHandle] = useState("");
  const [bio, setBio] = useState("");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/community/profile")
      .then((r) => r.json())
      .then((json) => {
        const p = json?.data?.profile;
        if (p) {
          setIsPublic(p.isPublicProfile);
          setHandle(p.publicHandle ?? "");
          setBio(p.publicBio ?? "");
        }
      })
      .catch(() => {});
  }, []);

  const { data: groups } = useQuery({
    queryKey: ["study-groups"],
    queryFn: async () => {
      const res = await fetch("/api/v1/community/groups");
      const json = await res.json();
      return (json?.data?.groups ?? []) as StudyGroupRow[];
    },
  });

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    const res = await fetch("/api/v1/community/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        isPublicProfile: isPublic,
        publicHandle: handle.trim() || undefined,
        publicBio: bio.trim() || null,
      }),
    });
    const json = await res.json();
    setProfileMsg(
      res.ok && json.success
        ? "Public profile settings saved."
        : json.error?.message || "Failed to save"
    );
  }

  async function createGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!groupName.trim()) return;
    await fetch("/api/v1/community/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_GROUP", name: groupName.trim() }),
    });
    setGroupName("");
    queryClient.invalidateQueries({ queryKey: ["study-groups"] });
  }

  async function joinGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteToken.trim()) return;
    await fetch("/api/v1/community/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "JOIN_BY_TOKEN",
        inviteToken: inviteToken.trim(),
      }),
    });
    setInviteToken("");
    queryClient.invalidateQueries({ queryKey: ["study-groups"] });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Community & Study Groups
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Optional public developer profile and invite-only study groups. Private notes, mistakes, and solutions remain private.
        </p>
      </div>

      {/* Public Profile Settings */}
      <Card className="p-5">
        <form onSubmit={saveProfile} className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <Globe className="h-4 w-4 text-[var(--accent-primary)]" />
              Public Developer Profile (Private by default)
            </h2>
            {isPublic && handle && (
              <Link
                href={`/u/${handle}`}
                className="text-xs text-[var(--accent-text)] hover:underline"
              >
                View /u/{handle} ↗
              </Link>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
            Enable public profile visibility
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="Public handle (e.g. prayush-dev)"
              className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            />
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Short bio..."
              className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            />
          </div>

          {profileMsg && (
            <p className="text-xs text-[var(--text-secondary)]">{profileMsg}</p>
          )}

          <Button type="submit" size="sm">
            Save Public Profile
          </Button>
        </form>
      </Card>

      {/* Study Groups */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="p-4">
          <form onSubmit={createGroup} className="flex gap-2">
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Create a study group..."
              className="h-9 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            />
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" />
              Create
            </Button>
          </form>
        </Card>

        <Card className="p-4">
          <form onSubmit={joinGroup} className="flex gap-2">
            <input
              type="text"
              value={inviteToken}
              onChange={(e) => setInviteToken(e.target.value)}
              placeholder="Paste invite token to join..."
              className="h-9 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs"
            />
            <Button type="submit" size="sm" variant="outline">
              Join Group
            </Button>
          </form>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {(groups ?? []).map((g) => (
          <Card key={g.id} className="p-5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold">
                <Users className="h-4 w-4 text-[var(--accent-primary)]" />
                {g.name}
              </h3>
              <Badge className="bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">
                {g.myRole} · {g.memberCount} member(s)
              </Badge>
            </div>
            {g.inviteToken && (
              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                Invite token: {g.inviteToken}
              </p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
