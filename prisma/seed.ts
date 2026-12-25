import { PrismaClient, Difficulty } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";
import { extractExternalProblemIdentity, slugify } from "../src/lib/utils/slug";

const prisma = new PrismaClient();

const SEED_PATTERNS = [
  { name: "Two Pointers", description: "Iterate with two indices to reduce nested loops." },
  { name: "Sliding Window", description: "Maintain a dynamic contiguous subarray or substring window." },
  { name: "Binary Search", description: "Halve the search space on monotonic predicates or sorted arrays." },
  { name: "Backtracking", description: "Explore decision trees recursively with state pruning." },
  { name: "Dynamic Programming", description: "Cache overlapping subproblems via memoization or tabulation." },
  { name: "Greedy", description: "Make locally optimal choices that lead to a global optimum." },
  { name: "Graph Traversal", description: "Explore nodes and edges using BFS, DFS, or topological sort." },
  { name: "Tree Traversal", description: "Process hierarchical nodes via DFS (pre/in/post) or BFS." },
  { name: "Monotonic Stack", description: "Maintain sorted stack invariants for next greater/smaller elements." },
  { name: "Hashing", description: "Use hash maps or sets for O(1) average lookup and grouping." },
  { name: "Prefix Sum", description: "Precompute cumulative sums for fast range queries." },
  { name: "Heap", description: "Use priority queues for top-K, streaming median, and scheduling." },
  { name: "Union Find", description: "Track connected components with path compression and union by rank." },
];

const SEED_TOPICS = [
  "Arrays",
  "Strings",
  "Linked Lists",
  "Trees",
  "Graphs",
  "Stacks",
  "Queues",
  "Heaps",
  "Dynamic Programming",
  "Mathematics",
];

const SEED_COMPANIES = [
  "Google",
  "Amazon",
  "Microsoft",
  "Meta",
  "Adobe",
  "Flipkart",
  "Uber",
  "Atlassian",
];

async function main() {
  console.log("Seeding AlgoByte database...");

  // 1. Bootstrap admin users from ADMIN_EMAILS if present
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  for (const email of adminEmails) {
    await prisma.user.upsert({
      where: { email },
      update: { role: "ADMIN" },
      create: { email, name: "Platform Admin", role: "ADMIN" },
    });
  }

  // 2. Seed Patterns
  const patternMap = new Map<string, string>();
  for (const p of SEED_PATTERNS) {
    const record = await prisma.pattern.upsert({
      where: { slug: slugify(p.name) },
      update: { name: p.name, description: p.description },
      create: { name: p.name, slug: slugify(p.name), description: p.description },
    });
    patternMap.set(p.name, record.id);
  }

  // 3. Seed Topics
  const topicMap = new Map<string, string>();
  for (const name of SEED_TOPICS) {
    const record = await prisma.topic.upsert({
      where: { slug: slugify(name) },
      update: { name },
      create: { name, slug: slugify(name) },
    });
    topicMap.set(name, record.id);
  }

  // 4. Seed Companies
  for (const name of SEED_COMPANIES) {
    await prisma.company.upsert({
      where: { slug: slugify(name) },
      update: { name },
      create: { name, slug: slugify(name) },
    });
  }

  // 5. Seed the single startup sheet: "Prayush DSA Pattern-wise Question"
  const patternSheetPath = path.join(
    __dirname,
    "data",
    "pattern-dsa-sheet.json"
  );

  const rawItems = JSON.parse(
    fs.readFileSync(patternSheetPath, "utf-8")
  ) as Array<{
    position: number;
    sectionTitle?: string | null;
    title: string;
    difficulty: Difficulty;
    problemUrl?: string | null;
    topics?: string[];
    patterns?: string[];
  }>;

  const prayushSheet = await prisma.sheet.upsert({
    where: { slug: "prayush-dsa-pattern-wise-question" },
    update: {
      name: "Prayush DSA Pattern-wise Question",
      description:
        "Pattern-wise DSA preparation sheet covering Two Pointers, Fast & Slow Pointers, Sliding Window, Kadane, Prefix Sum, Merge Intervals, LinkedList Reversal, Stack, Hash Maps, Binary Search, Heaps, Backtracking, Trees, Graphs, DP, and Greedy.",
      isPublished: true,
      isArchived: false,
      visibility: "PUBLIC",
      sortOrder: 1,
    },
    create: {
      name: "Prayush DSA Pattern-wise Question",
      slug: "prayush-dsa-pattern-wise-question",
      description:
        "Pattern-wise DSA preparation sheet covering Two Pointers, Fast & Slow Pointers, Sliding Window, Kadane, Prefix Sum, Merge Intervals, LinkedList Reversal, Stack, Hash Maps, Binary Search, Heaps, Backtracking, Trees, Graphs, DP, and Greedy.",
      isPublished: true,
      isArchived: false,
      visibility: "PUBLIC",
      sortOrder: 1,
    },
  });

  for (const item of rawItems) {
    const identity = extractExternalProblemIdentity(item.problemUrl ?? null);
    let question = null;

    if (identity.externalId) {
      question = await prisma.question.findUnique({
        where: { externalId: identity.externalId },
      });
    }
    if (!question && identity.canonicalUrl) {
      question = await prisma.question.findUnique({
        where: { canonicalUrl: identity.canonicalUrl },
      });
    }

    if (!question) {
      const baseSlug = slugify(item.title) || `q-${item.position}`;
      const slugTaken = await prisma.question.findUnique({
        where: { slug: baseSlug },
        select: { id: true },
      });
      const uniqueSlug = slugTaken ? `${baseSlug}-${item.position}` : baseSlug;

      question = await prisma.question.create({
        data: {
          title: item.title,
          slug: uniqueSlug,
          difficulty: item.difficulty,
          problemUrl: item.problemUrl ?? null,
          canonicalUrl: identity.canonicalUrl,
          externalId: identity.externalId,
          externalPlatform: identity.externalPlatform,
        },
      });
    }

    await prisma.questionSheet.upsert({
      where: {
        questionId_sheetId: {
          questionId: question.id,
          sheetId: prayushSheet.id,
        },
      },
      update: {
        position: item.position,
        sectionTitle: item.sectionTitle ?? null,
      },
      create: {
        questionId: question.id,
        sheetId: prayushSheet.id,
        position: item.position,
        sectionTitle: item.sectionTitle ?? null,
      },
    });

    for (const topicName of item.topics ?? []) {
      const topicId = topicMap.get(topicName);
      if (topicId) {
        await prisma.questionTopic.upsert({
          where: { questionId_topicId: { questionId: question.id, topicId } },
          update: {},
          create: { questionId: question.id, topicId },
        });
      }
    }

    for (const patternName of item.patterns ?? []) {
      const patternId = patternMap.get(patternName);
      if (patternId) {
        await prisma.questionPattern.upsert({
          where: {
            questionId_patternId: { questionId: question.id, patternId },
          },
          update: {},
          create: { questionId: question.id, patternId },
        });
      }
    }
  }

  console.log(
    `Seed completed: Prayush DSA Pattern-wise Question (${rawItems.length} questions).`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
