import { prisma } from "@/lib/prisma/client";

export async function getFilterOptions() {
  const [sheets, patterns, topics, companies] = await Promise.all([
    prisma.sheet.findMany({
      where: { isPublished: true, isArchived: false },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    }),
    prisma.pattern.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    prisma.topic.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    prisma.company.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  return { sheets, patterns, topics, companies };
}
