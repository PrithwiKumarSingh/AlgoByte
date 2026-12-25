"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemeMode, triggerEl?: HTMLElement | null) => void;
  toggleTheme: (triggerEl?: HTMLElement | null) => void;
}

const STORAGE_KEY = "algobyte-theme";

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyThemeToDom(resolved: ResolvedTheme) {
  const root = document.documentElement;
  if (resolved === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  root.style.colorScheme = resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("dark");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
    const initialMode: ThemeMode =
      stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
    const resolved = initialMode === "system" ? getSystemTheme() : initialMode;
    setThemeState(initialMode);
    setResolvedTheme(resolved);
    applyThemeToDom(resolved);

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      const currentStored = window.localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
      if (!currentStored || currentStored === "system") {
        const nextResolved = mq.matches ? "dark" : "light";
        setResolvedTheme(nextResolved);
        applyThemeToDom(nextResolved);
      }
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

  const setTheme = useCallback((next: ThemeMode, triggerEl?: HTMLElement | null) => {
    const nextResolved = next === "system" ? getSystemTheme() : next;
    window.localStorage.setItem(STORAGE_KEY, next);

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready: Promise<void>;
      };
    };

    if (!doc.startViewTransition || prefersReducedMotion || !triggerEl) {
      setThemeState(next);
      setResolvedTheme(nextResolved);
      applyThemeToDom(nextResolved);
      return;
    }

    const rect = triggerEl.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      setThemeState(next);
      setResolvedTheme(nextResolved);
      applyThemeToDom(nextResolved);
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 500,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    }).catch(() => {
      // Fallback safely if transition is interrupted
    });
  }, []);

  const toggleTheme = useCallback(
    (triggerEl?: HTMLElement | null) => {
      const next: ThemeMode = resolvedTheme === "dark" ? "light" : "dark";
      setTheme(next, triggerEl);
    },
    [resolvedTheme, setTheme]
  );

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
