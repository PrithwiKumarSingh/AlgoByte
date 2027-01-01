import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUserApi } from "@/server/policies/auth-policy";
import { prisma } from "@/lib/prisma/client";
import { ProgrammingLanguageEnum } from "@/lib/validations/question";
import { handleApiError, ok } from "@/lib/utils/api-response";
import type { Prisma } from "@prisma/client";

const PreferencesPatchSchema = z.object({
  timezone: z.string().min(1).max(64).optional(),
  defaultLanguage: ProgrammingLanguageEnum.optional(),
  editorTheme: z.enum(["auto", "vs-dark", "light"]).optional(),
  editorFontSize: z.number().int().min(10).max(24).optional(),
  editorFontFamily: z.string().min(1).max(80).optional(),
  editorTabSize: z.number().int().min(2).max(8).optional(),
  editorWordWrap: z.boolean().optional(),
  editorMinimap: z.boolean().optional(),
  editorLineNumbers: z.boolean().optional(),
  autoSaveEnabled: z.boolean().optional(),
  focusLayout: z.enum(["split", "code", "notes"]).optional(),
  shortcutsEnabled: z.boolean().optional(),
  dailyNewTarget: z.number().int().min(0).max(30).optional(),
  dailyRevisionTarget: z.number().int().min(0).max(30).optional(),
  preferredStudyDays: z.array(z.number().int().min(0).max(6)).optional(),
  notificationPrefs: z.record(z.unknown()).optional(),
  privacyPrefs: z.record(z.unknown()).optional(),
});

export async function GET() {
  try {
    const user = await requireUserApi();
    const pref = await prisma.userPreference.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
    return ok({ preferences: pref });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireUserApi();
    const body = PreferencesPatchSchema.parse(await req.json());

    const pref = await prisma.userPreference.upsert({
      where: { userId: user.id },
      update: {
        ...(body.timezone !== undefined ? { timezone: body.timezone } : {}),
        ...(body.defaultLanguage !== undefined
          ? { defaultLanguage: body.defaultLanguage }
          : {}),
        ...(body.editorTheme !== undefined ? { editorTheme: body.editorTheme } : {}),
        ...(body.editorFontSize !== undefined
          ? { editorFontSize: body.editorFontSize }
          : {}),
        ...(body.editorFontFamily !== undefined
          ? { editorFontFamily: body.editorFontFamily }
          : {}),
        ...(body.editorTabSize !== undefined
          ? { editorTabSize: body.editorTabSize }
          : {}),
        ...(body.editorWordWrap !== undefined
          ? { editorWordWrap: body.editorWordWrap }
          : {}),
        ...(body.editorMinimap !== undefined
          ? { editorMinimap: body.editorMinimap }
          : {}),
        ...(body.editorLineNumbers !== undefined
          ? { editorLineNumbers: body.editorLineNumbers }
          : {}),
        ...(body.autoSaveEnabled !== undefined
          ? { autoSaveEnabled: body.autoSaveEnabled }
          : {}),
        ...(body.focusLayout !== undefined ? { focusLayout: body.focusLayout } : {}),
        ...(body.shortcutsEnabled !== undefined
          ? { shortcutsEnabled: body.shortcutsEnabled }
          : {}),
        ...(body.dailyNewTarget !== undefined
          ? { dailyNewTarget: body.dailyNewTarget }
          : {}),
        ...(body.dailyRevisionTarget !== undefined
          ? { dailyRevisionTarget: body.dailyRevisionTarget }
          : {}),
        ...(body.preferredStudyDays !== undefined
          ? { preferredStudyDays: body.preferredStudyDays }
          : {}),
        ...(body.notificationPrefs !== undefined
          ? {
              notificationPrefs:
                body.notificationPrefs as Prisma.InputJsonValue,
            }
          : {}),
        ...(body.privacyPrefs !== undefined
          ? { privacyPrefs: body.privacyPrefs as Prisma.InputJsonValue }
          : {}),
      },
      create: {
        userId: user.id,
        timezone: body.timezone ?? "UTC",
        defaultLanguage: body.defaultLanguage ?? "PYTHON",
        editorTheme: body.editorTheme ?? "auto",
        editorFontSize: body.editorFontSize ?? 13,
        editorTabSize: body.editorTabSize ?? 2,
        editorWordWrap: body.editorWordWrap ?? true,
        editorMinimap: body.editorMinimap ?? false,
        editorLineNumbers: body.editorLineNumbers ?? true,
        autoSaveEnabled: body.autoSaveEnabled ?? true,
        focusLayout: body.focusLayout ?? "split",
        shortcutsEnabled: body.shortcutsEnabled ?? true,
      },
    });

    return ok({ preferences: pref });
  } catch (error) {
    return handleApiError(error);
  }
}
