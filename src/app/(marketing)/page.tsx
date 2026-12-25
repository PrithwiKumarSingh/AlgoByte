import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  Code2,
  FileText,
  Layers,
  Network,
} from "lucide-react";
import { MarketingNavbar } from "@/components/marketing/marketing-navbar";
import { AlgorithmVisualizer } from "@/components/marketing/algorithm-visualizer";
import { Card } from "@/components/ui/primitives";

const FEATURES = [
  {
    icon: <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />,
    title: "Featured DSA Sheets",
    description:
      "Follow curated sheets like Blind 75, NeetCode 150, and Striver A2Z with independent per-sheet progress tracking.",
  },
  {
    icon: <Network className="h-4 w-4 text-[var(--accent-primary)]" />,
    title: "Pattern-Based Preparation",
    description:
      "Group problems by Sliding Window, Two Pointers, Binary Search, Backtracking, and Dynamic Programming.",
  },
  {
    icon: <Building2 className="h-4 w-4 text-[var(--accent-primary)]" />,
    title: "Company-Wise Preparation",
    description:
      "Filter canonical questions by company tags imported through the admin sheet management system.",
  },
  {
    icon: <Code2 className="h-4 w-4 text-[var(--accent-primary)]" />,
    title: "Personal Code Notebook",
    description:
      "Store multiple approaches (Brute Force, Better, Optimal) per question in a private Monaco editor.",
  },
  {
    icon: <FileText className="h-4 w-4 text-[var(--accent-primary)]" />,
    title: "Rich-Text Learning Notes",
    description:
      "Capture intuition, edge cases, mistakes, and complexity notes in a Notion-style Tiptap editor with auto-save.",
  },
  {
    icon: <BarChart3 className="h-4 w-4 text-[var(--accent-primary)]" />,
    title: "Progress & Analytics",
    description:
      "Monitor difficulty distribution, pattern mastery, revision queues, and your daily preparation heatmap.",
  },
];

const FAQS = [
  {
    q: "Does AlgoByte execute my submitted code?",
    a: "No. AlgoByte is strictly a structured code-storage, note-taking, and DSA preparation workspace. Your solutions are saved privately in PostgreSQL for revision.",
  },
  {
    q: "How does progress sync across multiple DSA sheets?",
    a: "Questions are stored as canonical records. When you mark a question solved, every sheet containing that canonical question reflects your updated completion.",
  },
  {
    q: "How are new DSA sheets added?",
    a: "Administrators can create a new DSA sheet and paste a structured JSON array of questions directly in the Create DSA Sheet console.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <MarketingNavbar />

      <main>
        {/* 1. Hero Section */}
        <section className="mx-auto max-w-7xl px-4 pt-16 pb-14 sm:px-6 lg:px-8 lg:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
              <Layers className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Structured Interview Preparation Workspace
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              Master DSA. Track Your Progress. Ace Your Interviews.
            </h1>
            <p className="mt-4 text-base text-[var(--text-secondary)] sm:text-lg">
              Your personal workspace for structured DSA preparation. Practice proven coding interview sheets, organize solutions, document your logic, and track your growth.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[var(--accent-primary)] px-5 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
              >
                Start Preparing
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#features"
                className="inline-flex h-10 items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                Explore Features
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Interactive Algorithm Visualization */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
          <AlgorithmVisualizer />
        </section>

        {/* 3. Features Grid */}
        <section
          id="features"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight">
                Built for deliberate interview practice
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Everything you need to organize sheets, store clean solutions, and revisit tricky problems.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <Card key={f.title} className="p-5 space-y-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--accent-soft)]">
                    {f.icon}
                  </div>
                  <h3 className="text-sm font-semibold">{f.title}</h3>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {f.description}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Sheets & How It Works */}
        <section id="sheets" className="py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div id="how-it-works" className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Choose a DSA Sheet",
                  desc: "Start with Blind 75, NeetCode 150, Striver A2Z, or custom sheets published by your team.",
                },
                {
                  step: "02",
                  title: "Save Solutions & Notes",
                  desc: "Write multiple approaches in Monaco and document intuition and edge cases in Tiptap.",
                },
                {
                  step: "03",
                  title: "Revise & Track Analytics",
                  desc: "Flag problems for revision, track confidence levels, and monitor pattern mastery.",
                },
              ].map((item) => (
                <Card key={item.step} className="p-6 space-y-2">
                  <span className="font-mono text-xs font-semibold text-[var(--accent-text)]">
                    STEP {item.step}
                  </span>
                  <h3 className="text-base font-semibold">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.desc}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 5. FAQ */}
        <section
          id="faq"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-16"
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className="mb-8 text-center text-2xl font-semibold tracking-tight">
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {FAQS.map((item) => (
                <Card key={item.q} className="p-5 space-y-1.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-[var(--accent-primary)]" />
                    {item.q}
                  </h3>
                  <p className="pl-6 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.a}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--text-muted)] sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-[var(--accent-primary)]" />
            <span>AlgoByte — DSA Preparation Platform</span>
          </div>
          <div className="flex gap-5">
            <Link href="/login" className="hover:text-[var(--text-primary)]">
              Sign In
            </Link>
            <Link href="#features" className="hover:text-[var(--text-primary)]">
              Features
            </Link>
            <Link href="#faq" className="hover:text-[var(--text-primary)]">
              FAQ
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
