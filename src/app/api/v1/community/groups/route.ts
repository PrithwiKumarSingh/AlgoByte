import { NextRequest } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { slugify } from "@/lib/utils/slug";
import { AppError, handleApiError, ok } from "@/lib/utils/api-response";

const GroupActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_GROUP"),
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(1000).nullable().optional(),
  }),
  z.object({
    action: z.literal("JOIN_BY_TOKEN"),
    inviteToken: z.string().min(6),
  }),
  z.object({
    action: z.literal("LEAVE_GROUP"),
    groupId: z.string().min(1),
  }),
  z.object({
    action: z.literal("CREATE_CHALLENGE"),
    groupId: z.string().min(1),
    title: z.string().trim().min(2).max(140),
    targetCount: z.number().int().min(1).max(500),
    days: z.number().int().min(1).max(90).default(7),
  }),
]);

export async function GET() {
  try {
    const user = await requireUserApi();
    const memberships = await prisma.studyGroupMember.findMany({
      where: { userId: user.id },
      include: {
        group: {
          include: {
            members: {
              include: {
                user: { select: { id: true, name: true } },
              },
            },
            challenges: {
              include: { participants: true },
              orderBy: { createdAt: "desc" },
            },
          },
        },
      },
    });

    const groups = memberships.map((m) => ({
      id: m.group.id,
      name: m.group.name,
      slug: m.group.slug,
      description: m.group.description,
      myRole: m.role,
      inviteToken: m.role === "OWNER" || m.role === "ADMIN" ? m.group.inviteToken : null,
      memberCount: m.group.members.length,
      members: m.group.members.map((mem) => ({
        userId: mem.userId,
        name: mem.shareStats ? mem.user.name || "Developer" : "Private Member",
        role: mem.role,
      })),
      challenges: m.group.challenges,
    }));

    return ok({ groups });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = GroupActionSchema.parse(await req.json());

    if (body.action === "CREATE_GROUP") {
      const slug = `${slugify(body.name) || "group"}-${Date.now().toString(36)}`;
      const inviteToken = crypto.randomBytes(12).toString("hex");
      const inviteExpiresAt = new Date(Date.now() + 14 * 86_400_000);

      const group = await prisma.studyGroup.create({
        data: {
          name: body.name,
          slug,
          description: body.description ?? null,
          ownerId: user.id,
          inviteToken,
          inviteExpiresAt,
          members: {
            create: {
              userId: user.id,
              role: "OWNER",
              shareStats: true,
            },
          },
        },
      });
      return ok({ group }, 201);
    }

    if (body.action === "JOIN_BY_TOKEN") {
      const group = await prisma.studyGroup.findUnique({
        where: { inviteToken: body.inviteToken },
      });
      if (!group) {
        throw new AppError("Invalid invitation token", 404, "INVALID_INVITE");
      }
      if (group.inviteExpiresAt && group.inviteExpiresAt < new Date()) {
        throw new AppError("Invitation token has expired", 400, "EXPIRED_INVITE");
      }

      await prisma.studyGroupMember.upsert({
        where: { groupId_userId: { groupId: group.id, userId: user.id } },
        update: {},
        create: { groupId: group.id, userId: user.id, role: "MEMBER" },
      });
      return ok({ joinedGroupId: group.id });
    }

    if (body.action === "LEAVE_GROUP") {
      await prisma.studyGroupMember.deleteMany({
        where: { groupId: body.groupId, userId: user.id, role: { not: "OWNER" } },
      });
      return ok({ left: true });
    }

    // CREATE_CHALLENGE
    const membership = await prisma.studyGroupMember.findUnique({
      where: { groupId_userId: { groupId: body.groupId, userId: user.id } },
    });
    if (!membership) {
      throw new AppError("Not a member of this group", 403, "FORBIDDEN");
    }

    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + body.days * 86_400_000);
    const challenge = await prisma.challenge.create({
      data: {
        groupId: body.groupId,
        title: body.title,
        targetCount: body.targetCount,
        startDate,
        endDate,
        participants: {
          create: { userId: user.id },
        },
      },
    });
    return ok({ challenge }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
