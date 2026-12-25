"use client";

import React, { useRef } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "@/components/providers/theme-provider";
import { Card } from "@/components/ui/primitives";

const OPTIONS: Array<{ mode: ThemeMode; label: string; icon: React.ReactNode }> = [
  { mode: "light", label: "Light", icon: <Sun className="h-4 w-4" /> },
  { mode: "dark", label: "Dark", icon: <Moon className="h-4 w-4" /> },
  { mode: "system", label: "System", icon: <Monitor className="h-4 w-4" /> },
];

export function ThemePreferenceCard() {
  const { theme, setTheme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <Card className="p-5 space-y-3">
      <h2 className="text-sm font-semibold text-[var(--text-primary)]">
        Theme Preference
      </h2>
      <p className="text-xs text-[var(--text-secondary)]">
        Choose light, dark, or follow your operating system preference.
      </p>
      <div ref={containerRef} className="grid grid-cols-3 gap-2 pt-1">
        {OPTIONS.map((opt) => (
          <button
            key={opt.mode}
            type="button"
            onClick={(e) => setTheme(opt.mode, e.currentTarget)}
            className={`flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
              theme === opt.mode
                ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            {opt.icon}
            {opt.label}
          </button>
        ))}
      </div>
    </Card>
  );
}
