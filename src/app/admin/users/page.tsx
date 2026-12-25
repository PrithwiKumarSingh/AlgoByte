import { prisma } from "@/lib/prisma/client";
import { Badge, Card } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { progress: true, solutions: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          User Management
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Registered Google OAuth users and their preparation activity.
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Tracked Questions</th>
                <th className="px-4 py-3">Saved Solutions</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[var(--text-primary)]">
                      {u.name || "Developer"}
                    </p>
                    <p className="text-[var(--text-muted)]">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      className={
                        u.role === "ADMIN"
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                          : "bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
                      }
                    >
                      {u.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono">{u._count.progress}</td>
                  <td className="px-4 py-3 font-mono">{u._count.solutions}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)]">
                    {u.createdAt.toISOString().slice(0, 10)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
