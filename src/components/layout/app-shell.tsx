"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  BookMarked,
  BookOpen,
  Building2,
  Calendar,
  CalendarDays,
  Code2,
  FileCode2,
  FolderPlus,
  GitMerge,
  Globe,
  History,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageSquarePlus,
  Network,
  RotateCcw,
  Settings,
  Shield,
  Shuffle,
  StickyNote,
  Tags,
  Target,
  Timer,
  Users,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { CommandPalette } from "@/components/layout/command-palette";
import { NotificationBell } from "@/components/layout/notification-bell";
import { cn } from "@/lib/utils/cn";
import { signOutAction } from "@/app/actions/auth-actions";
import type { UserRole } from "@prisma/client";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const USER_NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/planner", label: "Daily Planner", icon: <CalendarDays className="h-4 w-4" /> },
  { href: "/calendar", label: "Calendar", icon: <Calendar className="h-4 w-4" /> },
  { href: "/goals", label: "Goals", icon: <Target className="h-4 w-4" /> },
  { href: "/sheets", label: "DSA Sheets", icon: <BookOpen className="h-4 w-4" /> },
  { href: "/compare-sheets", label: "Compare Sheets", icon: <GitMerge className="h-4 w-4" /> },
  { href: "/questions", label: "All Questions", icon: <ListChecks className="h-4 w-4" /> },
  { href: "/random", label: "Random Question", icon: <Shuffle className="h-4 w-4" /> },
  { href: "/patterns", label: "Patterns", icon: <Network className="h-4 w-4" /> },
  { href: "/handbook", label: "Pattern Handbook", icon: <BookMarked className="h-4 w-4" /> },
  { href: "/templates", label: "Code Templates", icon: <Code2 className="h-4 w-4" /> },
  { href: "/flashcards", label: "Flashcards", icon: <Layers className="h-4 w-4" /> },
  { href: "/notes", label: "My Notes", icon: <StickyNote className="h-4 w-4" /> },
  { href: "/companies", label: "Companies", icon: <Building2 className="h-4 w-4" /> },
  { href: "/solutions", label: "My Solutions", icon: <FileCode2 className="h-4 w-4" /> },
  { href: "/error-book", label: "Error Book", icon: <AlertTriangle className="h-4 w-4" /> },
  { href: "/attempts", label: "Attempt History", icon: <History className="h-4 w-4" /> },
  { href: "/revision", label: "Revision", icon: <RotateCcw className="h-4 w-4" /> },
  { href: "/mock-interviews", label: "Mock Interviews", icon: <Timer className="h-4 w-4" /> },
  { href: "/analytics", label: "Analytics", icon: <BarChart3 className="h-4 w-4" /> },
  { href: "/community", label: "Community", icon: <Globe className="h-4 w-4" /> },
  { href: "/feedback", label: "Feedback", icon: <MessageSquarePlus className="h-4 w-4" /> },
  { href: "/settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin/dashboard", label: "Admin Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/admin/sheets", label: "DSA Sheets", icon: <BookOpen className="h-4 w-4" /> },
  { href: "/admin/sheets/new", label: "Create Sheet (JSON)", icon: <FolderPlus className="h-4 w-4" /> },
  { href: "/admin/questions", label: "Questions", icon: <ListChecks className="h-4 w-4" /> },
  { href: "/admin/patterns", label: "Patterns", icon: <Network className="h-4 w-4" /> },
  { href: "/admin/handbook", label: "Pattern Handbook", icon: <BookMarked className="h-4 w-4" /> },
  { href: "/admin/topics", label: "Topics", icon: <Tags className="h-4 w-4" /> },
  { href: "/admin/companies", label: "Companies", icon: <Building2 className="h-4 w-4" /> },
  { href: "/admin/users", label: "Users", icon: <Users className="h-4 w-4" /> },
  { href: "/admin/feedback", label: "Feedback", icon: <MessageSquarePlus className="h-4 w-4" /> },
  { href: "/admin/settings", label: "Platform Settings", icon: <Settings className="h-4 w-4" /> },
];

export function AppShell({
  user,
  mode,
  children,
}: {
  user: {
    name: string | null;
    email: string;
    image: string | null;
    role: UserRole;
  };
  mode: "user" | "admin";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = mode === "admin" ? ADMIN_NAV : USER_NAV;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent-primary)] text-white">
              <Code2 className="h-4 w-4" />
            </span>
            <span>AlgoByte</span>
            {mode === "admin" && (
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Admin
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-0.5 p-3" aria-label="Sidebar Navigation">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                item.href !== "/admin/dashboard" &&
                pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[var(--border-subtle)] p-3 space-y-2">
        {user.role === "ADMIN" && (
          <Link
            href={mode === "admin" ? "/dashboard" : "/admin/dashboard"}
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            {mode === "admin" ? (
              <>
                <Layers className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Switch to User Workspace
              </>
            ) : (
              <>
                <Shield className="h-3.5 w-3.5 text-amber-500" />
                Open Admin Console
              </>
            )}
          </Link>
        )}

        <div className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-[var(--text-primary)]">
              {user.name || "Developer"}
            </p>
            <p className="truncate text-[11px] text-[var(--text-muted)]">
              {user.email}
            </p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              title="Sign out"
              aria-label="Sign out"
              className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-xs font-medium text-[var(--text-muted)]">
              {mode === "admin" ? "Admin Console" : "Preparation Workspace"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <CommandPalette />
            <NotificationBell />
            {mode === "admin" && (
              <Link
                href="/admin/sheets/new"
                className="hidden items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] sm:inline-flex"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                Create Sheet
              </Link>
            )}
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
