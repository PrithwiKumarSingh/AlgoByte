import { auth } from "@/lib/auth/config";
import { prisma } from "@/lib/prisma/client";
import { AppError } from "@/lib/utils/api-response";
import type { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: UserRole;
}

/**
 * Fetches the authenticated user from the server session and verifies
 * their current database record and role.
 */
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      role: true,
    },
  });

  return dbUser;
}

/**
 * API / Server Action guard: throws 401 if unauthenticated.
 */
export async function requireUserApi(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }
  return user;
}

/**
 * API / Server Action guard: throws 401 if unauthenticated, 403 if not ADMIN.
 */
export async function requireAdminApi(): Promise<AuthenticatedUser> {
  const user = await requireUserApi();
  if (user.role !== "ADMIN") {
    throw new AppError("Administrator privileges required", 403, "FORBIDDEN");
  }
  return user;
}

/**
 * Server Component page guard: redirects to /login if unauthenticated.
 */
export async function requireUserPage(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

/**
 * Server Component page guard: redirects to /login or /dashboard if not ADMIN.
 */
export async function requireAdminPage(): Promise<AuthenticatedUser> {
  const user = await requireUserPage();
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }
  return user;
}
