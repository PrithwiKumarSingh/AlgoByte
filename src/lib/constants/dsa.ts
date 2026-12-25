import type { Difficulty, ProgrammingLanguage, QuestionStatus } from "@prisma/client";

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; badgeClass: string; order: number }
> = {
  EASY: {
    label: "Easy",
    badgeClass: "bg-[var(--status-easy-bg)] text-[var(--status-easy-text)]",
    order: 1,
  },
  MEDIUM: {
    label: "Medium",
    badgeClass: "bg-[var(--status-medium-bg)] text-[var(--status-medium-text)]",
    order: 2,
  },
  HARD: {
    label: "Hard",
    badgeClass: "bg-[var(--status-hard-bg)] text-[var(--status-hard-text)]",
    order: 3,
  },
};

export const QUESTION_STATUS_META: Record<
  QuestionStatus,
  { label: string; shortLabel: string; colorClass: string; isCompleted: boolean }
> = {
  NOT_STARTED: {
    label: "Not Started",
    shortLabel: "Todo",
    colorClass: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
    isCompleted: false,
  },
  ATTEMPTED: {
    label: "Attempted",
    shortLabel: "Attempted",
    colorClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    isCompleted: false,
  },
  SOLVED: {
    label: "Solved",
    shortLabel: "Solved",
    colorClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    isCompleted: true,
  },
  NEEDS_REVISION: {
    label: "Needs Revision",
    shortLabel: "Revise",
    colorClass: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
    isCompleted: true,
  },
  MASTERED: {
    label: "Mastered",
    shortLabel: "Mastered",
    colorClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
    isCompleted: true,
  },
};

export const PROGRAMMING_LANGUAGES: Record<
  ProgrammingLanguage,
  { label: string; monacoId: string; starterCode: string }
> = {
  PYTHON: {
    label: "Python",
    monacoId: "python",
    starterCode: `def solve():\n    # Write your solution here (stored for personal revision)\n    pass\n`,
  },
  TYPESCRIPT: {
    label: "TypeScript",
    monacoId: "typescript",
    starterCode: `export function solve(): void {\n  // Write your solution here (stored for personal revision)\n}\n`,
  },
  JAVASCRIPT: {
    label: "JavaScript",
    monacoId: "javascript",
    starterCode: `function solve() {\n  // Write your solution here (stored for personal revision)\n}\n`,
  },
  JAVA: {
    label: "Java",
    monacoId: "java",
    starterCode: `class Solution {\n    public void solve() {\n        // Write your solution here\n    }\n}\n`,
  },
  CPP: {
    label: "C++",
    monacoId: "cpp",
    starterCode: `#include <bits/stdc++.h>\nusing namespace std;\n\nclass Solution {\npublic:\n    void solve() {\n        // Write your solution here\n    }\n};\n`,
  },
  C: {
    label: "C",
    monacoId: "c",
    starterCode: `#include <stdio.h>\n\nvoid solve(void) {\n    // Write your solution here\n}\n`,
  },
  GO: {
    label: "Go",
    monacoId: "go",
    starterCode: `package main\n\nfunc solve() {\n\t// Write your solution here\n}\n`,
  },
  RUST: {
    label: "Rust",
    monacoId: "rust",
    starterCode: `impl Solution {\n    pub fn solve() {\n        // Write your solution here\n    }\n}\n`,
  },
};

export const APP_LIMITS = {
  MAX_SOLUTION_CODE_BYTES: Number(process.env.MAX_SOLUTION_CODE_BYTES ?? 65536),
};
