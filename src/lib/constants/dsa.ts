import type { Difficulty, ProgrammingLanguage, QuestionStatus } from "@prisma/client";
import type { MistakeCategory } from "@prisma/client";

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

export const CONFIDENCE_LEVELS: Array<{
  level: number;
  label: string;
  shortLabel: string;
}> = [
  { level: 1, label: "1 — Not understood", shortLabel: "Not understood" },
  { level: 2, label: "2 — Need complete solution", shortLabel: "Need solution" },
  { level: 3, label: "3 — Can solve with hints", shortLabel: "With hints" },
  { level: 4, label: "4 — Can solve independently", shortLabel: "Independent" },
  {
    level: 5,
    label: "5 — Can explain and optimize independently",
    shortLabel: "Explain & optimize",
  },
];

export const REVISION_FEEDBACK_META = {
  FORGOT_COMPLETELY: { label: "Forgot completely", defaultDays: 1 },
  REMEMBERED_PARTIALLY: { label: "Remembered partially", defaultDays: 3 },
  SOLVED_WITH_HINTS: { label: "Solved with hints", defaultDays: 3 },
  SOLVED_INDEPENDENTLY: { label: "Solved independently", defaultDays: 7 },
  MASTERED: { label: "Mastered", defaultDays: 30 },
} as const;

export const MISTAKE_CATEGORY_META = {
  LOGIC_ERROR: "Logic error",
  EDGE_CASE: "Edge case",
  TIME_LIMIT_EXCEEDED: "Time Limit Exceeded",
  SPACE_COMPLEXITY: "Space complexity issue",
  INTEGER_OVERFLOW: "Integer overflow",
  INCORRECT_PATTERN: "Incorrect pattern selection",
  INCORRECT_DATA_STRUCTURE: "Incorrect data structure",
  OFF_BY_ONE: "Off-by-one error",
  INCORRECT_RECURSION: "Incorrect recursion",
  INCORRECT_BASE_CASE: "Incorrect base case",
  IMPLEMENTATION_ERROR: "Implementation error",
  MISUNDERSTOOD_PROBLEM: "Misunderstood problem",
  OTHER: "Other",
} satisfies Record<MistakeCategory, string>;

export const MISTAKE_SEVERITY_META = {
  LOW: { label: "Low", badgeClass: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-300" },
  MEDIUM: { label: "Medium", badgeClass: "bg-amber-500/15 text-amber-600 dark:text-amber-300" },
  HIGH: { label: "High", badgeClass: "bg-orange-500/15 text-orange-600 dark:text-orange-300" },
  CRITICAL: { label: "Critical", badgeClass: "bg-red-500/15 text-red-600 dark:text-red-300" },
} as const;

export const ATTEMPT_OUTCOME_META = {
  UNABLE_TO_SOLVE: { label: "Unable to solve", colorClass: "bg-red-500/15 text-red-600 dark:text-red-300" },
  PARTIALLY_SOLVED: { label: "Partially solved", colorClass: "bg-amber-500/15 text-amber-600 dark:text-amber-300" },
  SOLVED_WITH_HINTS: { label: "Solved with hints", colorClass: "bg-orange-500/15 text-orange-600 dark:text-orange-300" },
  SOLVED_AFTER_SOLUTION: { label: "Solved after viewing solution", colorClass: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-300" },
  SOLVED_INDEPENDENTLY: { label: "Solved independently", colorClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300" },
} as const;
