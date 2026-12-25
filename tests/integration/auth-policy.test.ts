import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/utils/api-response";

const mockAuth = vi.fn();
const mockFindUnique = vi.fn();

vi.mock("@/lib/auth/config", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/prisma/client", () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
  },
}));

describe("Server-side authorization policies", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated requests with 401", async () => {
    mockAuth.mockResolvedValue(null);
    const { requireUserApi } = await import("@/server/policies/auth-policy");

    await expect(requireUserApi()).rejects.toMatchObject({
      statusCode: 401,
      code: "UNAUTHORIZED",
    } satisfies Partial<AppError>);
  });

  it("rejects standard USER from admin endpoints with 403", async () => {
    mockAuth.mockResolvedValue({ user: { id: "u1" } });
    mockFindUnique.mockResolvedValue({
      id: "u1",
      email: "dev@example.com",
      name: "Dev",
      image: null,
      role: "USER",
    });

    const { requireAdminApi } = await import("@/server/policies/auth-policy");
    await expect(requireAdminApi()).rejects.toMatchObject({
      statusCode: 403,
      code: "FORBIDDEN",
    } satisfies Partial<AppError>);
  });

  it("allows ADMIN verified from database", async () => {
    mockAuth.mockResolvedValue({ user: { id: "a1" } });
    mockFindUnique.mockResolvedValue({
      id: "a1",
      email: "admin@example.com",
      name: "Admin",
      image: null,
      role: "ADMIN",
    });

    const { requireAdminApi } = await import("@/server/policies/auth-policy");
    const admin = await requireAdminApi();
    expect(admin.role).toBe("ADMIN");
  });
});
